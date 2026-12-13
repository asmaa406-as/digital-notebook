import { useId, useState } from 'react'
import { LIMITS } from '../../services/content.js'
import { uploadImage } from '../../services/imageUpload.js'
import ImageView from './ImageView.jsx'

export default function ImageBlockEditor({ block, userId, onChange, onUploaded }) {
  const id = useId()
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  async function handleFile(e) {
    const file = e.target.files?.[0]
    e.target.value = '' // allow choosing the same file again
    if (!file) return
    setError('')
    setUploading(true)
    const { path, error: uploadError } = await uploadImage(file, userId)
    setUploading(false)
    if (uploadError) {
      setError(uploadError)
      return
    }
    onUploaded(path)
    onChange({ path })
  }

  return (
    <div>
      {block.path ? (
        <ImageView key={block.path} path={block.path} caption={block.caption} />
      ) : (
        <div className="field">
          <label className="field__label" htmlFor={`${id}-file`}>
            اختاري صورة (JPG أو PNG أو WebP، حتى 5 MB)
          </label>
          <input
            id={`${id}-file`}
            className="field__input"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFile}
            disabled={uploading}
          />
        </div>
      )}
      {uploading && (
        <p className="status" role="status">
          جاري رفع الصورة…
        </p>
      )}
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      {block.path && (
        <div className="field">
          <label className="field__label" htmlFor={`${id}-caption`}>
            وصف الصورة (اختياري)
          </label>
          <input
            id={`${id}-caption`}
            className="field__input"
            type="text"
            maxLength={LIMITS.caption}
            value={block.caption}
            onChange={(e) => onChange({ caption: e.target.value })}
          />
        </div>
      )}
    </div>
  )
}
