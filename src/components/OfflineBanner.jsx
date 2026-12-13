import { useOnlineStatus } from '../services/useOnlineStatus.js'

export default function OfflineBanner() {
  const online = useOnlineStatus()
  if (online) return null
  return (
    <p className="offline-banner" role="status">
      مفيش اتصال بالإنترنت. أي تعديل مش هيتحفظ لحد ما النت يرجع.
    </p>
  )
}
