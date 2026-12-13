import { useState } from 'react'
import { safeHttpUrl, youtubeId } from '../../services/urlUtils.js'

// YouTube is the only supported embed. Nothing loads until the user asks for it.
function YouTubePreview({ id, title }) {
  const [playing, setPlaying] = useState(false)

  if (!playing) {
    return (
      <div>
        <button className="btn btn--small" type="button" onClick={() => setPlaying(true)}>
          تشغيل المعاينة
        </button>
        <span className="row__meta"> (هتحمّل المحتوى من يوتيوب)</span>
      </div>
    )
  }

  return (
    <div className="video">
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${id}`}
        title={title || 'فيديو يوتيوب'}
        loading="lazy"
        referrerPolicy="strict-origin-when-cross-origin"
        sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox"
        allowFullScreen
      />
    </div>
  )
}

export default function LinkView({ url, title }) {
  const href = safeHttpUrl(url, { allowBare: false })
  if (!href) {
    return <p className="form-note">الرابط ده مش صالح، فمش هيتفتح.</p>
  }

  const ytId = youtubeId(href)
  const host = new URL(href).hostname

  return (
    <div className="linkcard">
      <a className="linkcard__title" href={href} target="_blank" rel="noopener noreferrer">
        {title || host}
      </a>
      {/* the original URL is always shown, even when there is a preview */}
      <span className="linkcard__url" dir="ltr">
        {href}
      </span>
      {ytId && <YouTubePreview id={ytId} title={title} />}
    </div>
  )
}
