import { useId } from 'react'
import { LIMITS } from '../../services/content.js'
import { safeHttpUrl } from '../../services/urlUtils.js'
import LinkView from './LinkView.jsx'

export default function LinkBlockEditor({ block, onChange }) {
  const id = useId()
  const validUrl = safeHttpUrl(block.url, { allowBare: false })

  // "example.com" becomes "https://example.com" when the field loses focus.
  function normalizeUrl() {
    const href = safeHttpUrl(block.url)
    if (href && href !== block.url) onChange({ url: href })
  }

  return (
    <div>
      <div className="field">
        <label className="field__label" htmlFor={`${id}-url`}>
          الرابط
        </label>
        <input
          id={`${id}-url`}
          className="field__input field__input--ltr"
          type="text"
          inputMode="url"
          value={block.url}
          onChange={(e) => onChange({ url: e.target.value })}
          onBlur={normalizeUrl}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor={`${id}-title`}>
          العنوان (اختياري)
        </label>
        <input
          id={`${id}-title`}
          className="field__input"
          type="text"
          maxLength={LIMITS.linkTitle}
          value={block.title}
          onChange={(e) => onChange({ title: e.target.value })}
        />
      </div>
      {block.url.trim() && !safeHttpUrl(block.url) && (
        <p className="form-error" role="alert">
          الرابط ده مش صالح. لازم يبدأ بـ http أو https.
        </p>
      )}
      {validUrl && <LinkView url={validUrl} title={block.title} />}
    </div>
  )
}
