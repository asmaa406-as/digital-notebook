import { createSaveController } from './saveController.js'
import {
  computeImageCleanup,
  contentForSave,
  imagePaths,
  validateContent,
} from './content.js'

// Everything about saving ONE page, outside React: the auto-save controller plus the
// bookkeeping it needs (last confirmed content, the page version we started from, and
// the images uploaded during this editing session).
//
// updatePageContent(pageId, content, expectedUpdatedAt) and removeImages(paths) are passed in,
// so this module has no dependency on Supabase and can be tested on its own.
export function createPageSession({
  pageId,
  initialContent,
  initialUpdatedAt,
  updatePageContent,
  removeImages,
  onStatus,
  online = true,
  timers,
}) {
  let saved = initialContent // last content the database confirmed
  let latest = initialContent // what the editor shows right now
  let updatedAt = initialUpdatedAt // version of the page we started from
  let uploads = new Set() // images uploaded here and not stored yet

  const dropFiles = (paths) => {
    if (paths.length) Promise.resolve(removeImages(paths)).catch(() => {})
  }

  const controller = createSaveController({
    online,
    onStatus,
    timers,
    save: async (content, { force }) => {
      // Empty placeholder blocks stay in the editor but are not stored yet.
      const { content: toSave, skipped } = contentForSave(content)
      const note = skipped > 0 ? 'فيه بلوك فاضي لسه مش محفوظ.' : ''

      const problem = validateContent(toSave)
      if (problem) return { invalid: true, message: problem }

      // Same as what the database already confirmed: nothing to send.
      if (JSON.stringify(toSave) === JSON.stringify(saved)) return { ok: true, note }

      const result = await updatePageContent(pageId, toSave, force ? null : updatedAt)
      if (result.conflict) return { conflict: true }
      if (!result.ok) return { error: true }

      updatedAt = result.updatedAt

      // Delete images nobody uses any more, but never one the editor still wants.
      const { remove, keepTracking } = computeImageCleanup({
        previouslySaved: saved,
        uploads,
        saved: toSave,
        latest,
      })
      dropFiles(remove)
      uploads = keepTracking
      saved = toSave

      return { ok: true, note }
    },
  })

  return {
    controller,
    // The editor content changed.
    change(content) {
      latest = content
      controller.change(content)
    },
    // An image was uploaded to Storage during this session.
    registerUpload(path) {
      uploads.add(path)
    },
    // Leaving without saving: remove uploads that never made it into the saved content.
    discardUnsavedUploads() {
      const keep = imagePaths(saved)
      dropFiles([...uploads].filter((p) => !keep.has(p)))
      uploads = new Set()
    },
    getSaved: () => saved,
    getUpdatedAt: () => updatedAt,
  }
}
