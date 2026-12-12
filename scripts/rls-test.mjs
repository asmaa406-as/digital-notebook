// Cross-user isolation test for RLS and Storage policies.
//
// Prerequisites:
//   - Run supabase/migrations/0001_init.sql
//   - Register two throwaway accounts through the app (confirmation off in dev)
//   - Put their credentials in .env.local (see .env.example)
//
// Run:  node --env-file=.env.local scripts/rls-test.mjs
// Uses only the anon key + each user's own login. Never use the service_role key.

import { createClient } from '@supabase/supabase-js'

const {
  VITE_SUPABASE_URL: url,
  VITE_SUPABASE_ANON_KEY: anonKey,
  TEST_USER_A_EMAIL: emailA,
  TEST_USER_A_PASSWORD: passwordA,
  TEST_USER_B_EMAIL: emailB,
  TEST_USER_B_PASSWORD: passwordB,
} = process.env

if (!url || !anonKey || !emailA || !passwordA || !emailB || !passwordB) {
  console.error('Missing env vars. See .env.example (TEST_USER_A_* / TEST_USER_B_*).')
  process.exit(1)
}

const BUCKET = 'notebook-images'
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
)

let failures = 0
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : detail ? '  -> ' + detail : ''}`)
  if (!ok) failures += 1
}

function newClient() {
  return createClient(url, anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}

async function login(email, password) {
  const client = newClient()
  const { data, error } = await client.auth.signInWithPassword({ email, password })
  if (error) throw new Error(`Login failed for ${email}: ${error.message}`)
  return { client, id: data.user.id }
}

const a = await login(emailA, passwordA)
const b = await login(emailB, passwordB)
const anon = newClient()

const filePath = `${a.id}/rls-test-${Date.now()}.png`
let sectionId = null
let pageId = null

try {
  // --- Setup: user A creates data and a file -------------------------------
  const sec = await a.client
    .from('sections')
    .insert({ name: 'RLS test section' })
    .select()
    .single()
  check('A can create a section', !sec.error && sec.data?.user_id === a.id, sec.error?.message)
  sectionId = sec.data?.id

  const pg = await a.client
    .from('pages')
    .insert({ section_id: sectionId, title: 'RLS test page' })
    .select()
    .single()
  check('A can create a page in own section', !pg.error, pg.error?.message)
  pageId = pg.data?.id

  const up = await a.client.storage
    .from(BUCKET)
    .upload(filePath, PNG, { contentType: 'image/png' })
  check('A can upload to own folder', !up.error, up.error?.message)

  const own = await a.client.storage.from(BUCKET).download(filePath)
  check('A can download own file', !own.error, own.error?.message)

  // --- User B must not see or change A's rows ------------------------------
  let r = await b.client.from('sections').select().eq('id', sectionId)
  check("B cannot read A's section", !r.error && r.data.length === 0, JSON.stringify(r))

  r = await b.client.from('pages').select().eq('id', pageId)
  check("B cannot read A's page", !r.error && r.data.length === 0, JSON.stringify(r))

  r = await b.client.from('sections').update({ name: 'hacked' }).eq('id', sectionId).select()
  check("B cannot update A's section", !r.error && r.data.length === 0, JSON.stringify(r))

  r = await b.client.from('pages').update({ title: 'hacked' }).eq('id', pageId).select()
  check("B cannot update A's page", !r.error && r.data.length === 0, JSON.stringify(r))

  r = await b.client.from('pages').delete().eq('id', pageId).select()
  check("B cannot delete A's page", !r.error && r.data.length === 0, JSON.stringify(r))

  r = await b.client.from('sections').delete().eq('id', sectionId).select()
  check("B cannot delete A's section", !r.error && r.data.length === 0, JSON.stringify(r))

  r = await b.client.from('sections').insert({ name: 'x', user_id: a.id })
  check('B cannot insert a section owned by A', !!r.error, 'insert was allowed')

  r = await b.client.from('pages').insert({ section_id: sectionId, title: 'planted' })
  check("B cannot add a page to A's section", !!r.error, 'insert was allowed')

  const own2 = await b.client.from('sections').insert({ name: 'B section' }).select().single()
  if (!own2.error) {
    r = await b.client.from('sections').update({ user_id: a.id }).eq('id', own2.data.id)
    check('B cannot hand own section over to A', !!r.error, 'update was allowed')
    await b.client.from('sections').delete().eq('id', own2.data.id)
  }

  r = await b.client.from('profiles').select()
  check(
    'B only sees own profile',
    !r.error && r.data.length === 1 && r.data[0].user_id === b.id,
    JSON.stringify(r),
  )

  // A's data is untouched
  const still = await a.client.from('sections').select().eq('id', sectionId).single()
  check("A's section is intact", !still.error && still.data.name === 'RLS test section')
  const stillPage = await a.client.from('pages').select().eq('id', pageId).single()
  check("A's page is intact", !stillPage.error && stillPage.data.title === 'RLS test page')

  // --- Storage isolation ----------------------------------------------------
  let s = await b.client.storage.from(BUCKET).download(filePath)
  check("B cannot download A's file", !!s.error, 'download succeeded')

  s = await b.client.storage.from(BUCKET).list(a.id)
  check("B cannot list A's folder", !s.error ? s.data.length === 0 : true, JSON.stringify(s.data))

  s = await b.client.storage
    .from(BUCKET)
    .upload(`${a.id}/planted.png`, PNG, { contentType: 'image/png' })
  check("B cannot upload into A's folder", !!s.error, 'upload succeeded')

  s = await b.client.storage.from(BUCKET).remove([filePath])
  check("B cannot delete A's file", !s.error ? s.data.length === 0 : true, JSON.stringify(s.data))

  const afterRemove = await a.client.storage.from(BUCKET).download(filePath)
  check("A's file is intact", !afterRemove.error, afterRemove.error?.message)

  // --- Bucket restrictions --------------------------------------------------
  s = await a.client.storage
    .from(BUCKET)
    .upload(`${a.id}/not-an-image.txt`, Buffer.from('hello'), { contentType: 'text/plain' })
  check('Non-image file type is rejected', !!s.error, 'upload succeeded')

  s = await a.client.storage
    .from(BUCKET)
    .upload(`${a.id}/too-big.png`, Buffer.alloc(6 * 1024 * 1024), { contentType: 'image/png' })
  check('File over 5 MB is rejected', !!s.error, 'upload succeeded')

  // --- Anonymous visitor ----------------------------------------------------
  r = await anon.from('sections').select()
  check('Anonymous cannot read sections', !!r.error || r.data.length === 0, JSON.stringify(r.data))

  r = await anon.from('pages').select()
  check('Anonymous cannot read pages', !!r.error || r.data.length === 0, JSON.stringify(r.data))

  s = await anon.storage.from(BUCKET).download(filePath)
  check('Anonymous cannot download files', !!s.error, 'download succeeded')
} catch (err) {
  failures += 1
  console.error('Test run aborted:', err.message)
} finally {
  // --- Cleanup (own data only) ---------------------------------------------
  if (sectionId) await a.client.from('sections').delete().eq('id', sectionId) // cascades to pages
  await a.client.storage.from(BUCKET).remove([filePath])
}

console.log(failures === 0 ? '\nAll checks passed.' : `\n${failures} check(s) FAILED.`)
process.exit(failures === 0 ? 0 : 1)