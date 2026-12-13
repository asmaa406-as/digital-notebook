import { supabase } from './supabase.js'
import { validateImageFile } from './imageType.js'

export const IMAGE_BUCKET = 'notebook-images'

// Files live under "<user_id>/<random>.<ext>", which is what the Storage policies expect.
export async function uploadImage(file, userId) {
  const { type, error: invalid } = await validateImageFile(file)
  if (!type) return { path: '', error: invalid }

  const path = `${userId}/${crypto.randomUUID()}.${type.ext}`
  const { error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .upload(path, file, { contentType: type.mime, upsert: false })
  if (error) return { path: '', error: 'معرفناش نرفع الصورة. جرّبي تاني.' }
  return { path, error: '' }
}

// The bucket is private: images are shown through short-lived signed URLs.
export async function getImageUrl(path) {
  const { data, error } = await supabase.storage
    .from(IMAGE_BUCKET)
    .createSignedUrl(path, 60 * 60)
  return error ? '' : data.signedUrl
}

export function removeImages(paths) {
  if (!paths.length) return Promise.resolve({ error: null })
  return supabase.storage.from(IMAGE_BUCKET).remove(paths)
}
