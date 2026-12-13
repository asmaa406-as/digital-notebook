import { supabase } from './supabase.js'

export const MAX_SECTION_NAME = 80
export const MAX_PAGE_TITLE = 200

// Postgres "invalid input syntax for type uuid" (e.g. /sections/abc in the URL)
export function isInvalidId(error) {
  return error?.code === '22P02'
}

// ---- Sections ------------------------------------------------------------
export function listSections() {
  return supabase
    .from('sections')
    .select('id, name, color, position')
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })
}

// Only section ids: counted on the client, avoids loading page content.
export function listPageSectionIds() {
  return supabase.from('pages').select('section_id')
}

export function getSection(id) {
  return supabase
    .from('sections')
    .select('id, name, color')
    .eq('id', id)
    .maybeSingle()
}

export function createSection({ name, color, position }) {
  return supabase
    .from('sections')
    .insert({ name, color, position })
    .select('id')
    .single()
}

export function updateSection(id, changes) {
  return supabase
    .from('sections')
    .update(changes)
    .eq('id', id)
    .select('id')
    .single()
}

export function deleteSection(id) {
  // Pages inside are removed by the database (on delete cascade).
  return supabase.from('sections').delete().eq('id', id)
}

// Swap the order of two sections by exchanging their position values.
export async function swapSectionPositions(a, b) {
  const results = await Promise.all([
    supabase.from('sections').update({ position: b.position }).eq('id', a.id),
    supabase.from('sections').update({ position: a.position }).eq('id', b.id),
  ])
  return { error: results.find((r) => r.error)?.error ?? null }
}

// ---- Pages ---------------------------------------------------------------
export function listPages(sectionId) {
  return supabase
    .from('pages')
    .select('id, title, position, updated_at')
    .eq('section_id', sectionId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true })
}

export function getPage(id) {
  return supabase
    .from('pages')
    .select('id, title, section_id, content, updated_at')
    .eq('id', id)
    .maybeSingle()
}

export function createPage({ sectionId, title, position }) {
  return supabase
    .from('pages')
    .insert({ section_id: sectionId, title, position })
    .select('id')
    .single()
}

export function updatePageTitle(id, title) {
  return supabase
    .from('pages')
    .update({ title })
    .eq('id', id)
    .select('id')
    .single()
}

// Saves page content. When expectedUpdatedAt is given, the update only applies if the
// page has not been changed since then (so another tab or device is never overwritten).
// Resolves to { ok, updatedAt } | { conflict } | { error }.
export async function updatePageContent(id, content, expectedUpdatedAt) {
  let query = supabase.from('pages').update({ content }).eq('id', id)
  if (expectedUpdatedAt) query = query.eq('updated_at', expectedUpdatedAt)
  const { data, error } = await query.select('updated_at').maybeSingle()
  if (error) return { error }
  if (!data) return { conflict: true } // no row matched: changed or deleted elsewhere
  return { ok: true, updatedAt: data.updated_at }
}

export function deletePage(id) {
  return supabase.from('pages').delete().eq('id', id)
}
