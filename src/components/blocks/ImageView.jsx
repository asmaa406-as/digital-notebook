import { useCallback, useEffect, useState } from 'react'
import { getImageUrl } from '../../services/imageUpload.js'

// Shows an image from the private bucket through a signed URL.
export default function ImageView({ path, caption }) {
  const [state, setState] = useState({ status: 'loading', url: '' })

  const load = useCallback(async () => {
    const url = await getImageUrl(path)
    setState(url ? { status: 'ready', url } : { status: 'error', url: '' })
  }, [path])

  useEffect(() => {
    load()
  }, [load])

  function retry() {
    setState({ status: 'loading', url: '' })
    load()
  }

  if (state.status === 'loading') {
    return (
      <p className="status" role="status">
        جاري تحميل الصورة…
      </p>
    )
  }

  if (state.status === 'error') {
    return (
      <div className="status" role="alert">
        <p>الصورة مش متاحة دلوقتي.</p>
        <button className="btn btn--small" type="button" onClick={retry}>
          حاولي تاني
        </button>
      </div>
    )
  }

  return (
    <figure className="figure">
      <img
        src={state.url}
        alt={caption || ''}
        loading="lazy"
        decoding="async"
        onError={() => setState({ status: 'error', url: '' })}
      />
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  )
}
