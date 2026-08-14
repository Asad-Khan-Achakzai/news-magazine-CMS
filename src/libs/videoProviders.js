/**
 * Client-side mirror of the backend's video URL parser — used for instant
 * provider detection and preview in the editor. The backend re-parses and
 * validates on save; this is UX sugar only.
 */

const YOUTUBE_ID = /^[A-Za-z0-9_-]{6,20}$/
const VIMEO_ID = /^\d{6,15}$/

export const PROVIDER_LABELS = {
  youtube: 'YouTube',
  vimeo: 'Vimeo',
  facebook: 'Facebook'
}

export function parseVideoUrl(rawUrl) {
  let url

  try {
    url = new URL(rawUrl)
  } catch {
    return null
  }

  if (url.protocol !== 'https:' && url.protocol !== 'http:') return null

  const host = url.hostname.toLowerCase().replace(/^www\.|^m\./, '')

  if (host === 'youtube.com' || host === 'youtube-nocookie.com' || host === 'youtu.be') {
    let id = null

    if (host === 'youtu.be') {
      id = url.pathname.split('/').filter(Boolean)[0] ?? null
    } else if (url.searchParams.get('v')) {
      id = url.searchParams.get('v')
    } else {
      const match = url.pathname.match(/^\/(?:embed|shorts|live)\/([^/?]+)/)

      id = match ? match[1] : null
    }

    if (!id || !YOUTUBE_ID.test(id)) return null

    return {
      provider: 'youtube',
      videoId: id,
      embedUrl: `https://www.youtube-nocookie.com/embed/${id}`,
      orientation: url.pathname.startsWith('/shorts/') ? 'portrait' : 'landscape'
    }
  }

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const match = url.pathname.match(/^\/(?:video\/)?(\d+)/)
    const id = match ? match[1] : null

    if (!id || !VIMEO_ID.test(id)) return null

    return { provider: 'vimeo', videoId: id, embedUrl: `https://player.vimeo.com/video/${id}`, orientation: 'landscape' }
  }

  if (host === 'facebook.com' || host === 'fb.watch') {
    let id = null

    if (host === 'fb.watch') {
      id = url.pathname.split('/').filter(Boolean)[0] ?? null
    } else if (url.searchParams.get('v')) {
      id = url.searchParams.get('v')
    } else {
      const match = url.pathname.match(/\/(?:videos|reel)\/(\d+)/)

      id = match ? match[1] : null
    }

    if (!id) return null

    const orientation = url.pathname.startsWith('/reel/') ? 'portrait' : 'landscape'
    const size = orientation === 'portrait' ? 'width=360&height=640' : 'width=560&height=315'

    return {
      provider: 'facebook',
      videoId: id,
      embedUrl: `https://www.facebook.com/plugins/video.php?href=${encodeURIComponent(url.toString())}&show_text=false&${size}`,
      orientation
    }
  }

  return null
}
