// Direct-to-R2 upload flow:
// 1. Ask our API for a presigned PUT URL (R2 credentials stay server-side).
// 2. PUT the file straight to R2 (no proxying through our API).
// 3. Register the asset metadata with our API (it derives the public URL from the key).
import { api } from '@/libs/api'

async function readImageDimensions(file) {
  try {
    const bitmap = await createImageBitmap(file)
    const dimensions = { width: bitmap.width, height: bitmap.height }

    bitmap.close()

    return dimensions
  } catch {
    // Some formats (e.g. certain AVIF files) may not decode; fall back to 1x1
    // so registration still succeeds — the real size is only used for hints.
    return { width: 1, height: 1 }
  }
}

function readVideoMetadata(file) {
  return new Promise(resolve => {
    const objectUrl = URL.createObjectURL(file)
    const video = document.createElement('video')

    const done = meta => {
      URL.revokeObjectURL(objectUrl)
      resolve(meta)
    }

    video.preload = 'metadata'
    video.onloadedmetadata = () =>
      done({
        width: video.videoWidth || 1280,
        height: video.videoHeight || 720,
        duration: Number.isFinite(video.duration) ? Math.round(video.duration * 10) / 10 : undefined
      })
    video.onerror = () => done({ width: 1280, height: 720 })
    video.src = objectUrl
  })
}

async function putToStorage(file, folder) {
  const signRes = await api.post('/media/sign-upload', {
    folder,
    contentType: file.type
  })

  const { uploadUrl, key, publicUrl, contentType } = signRes.data

  const uploadRes = await fetch(uploadUrl, {
    method: 'PUT',
    headers: { 'Content-Type': contentType },
    body: file
  })

  if (!uploadRes.ok) {
    throw new Error(`Upload to storage failed (${uploadRes.status})`)
  }

  return { key, publicUrl, contentType }
}

export async function uploadImage(file, { folder = 'articles' } = {}) {
  const { key, contentType } = await putToStorage(file, folder)
  const { width, height } = await readImageDimensions(file)

  const registerRes = await api.post('/media', {
    publicId: key,
    format: contentType.split('/')[1] === 'jpeg' ? 'jpg' : contentType.split('/')[1],
    width,
    height,
    bytes: file.size,
    folder
  })

  return registerRes.data.id
}

export async function uploadVideo(file, { folder = 'videos' } = {}) {
  const { key, publicUrl, contentType } = await putToStorage(file, folder)
  const { width, height, duration } = await readVideoMetadata(file)

  const registerRes = await api.post('/media', {
    publicId: key,
    kind: 'video',
    format: contentType.split('/')[1],
    mimeType: contentType,
    width,
    height,
    ...(duration ? { duration } : {}),
    bytes: file.size,
    folder
  })

  return { id: registerRes.data.id, url: publicUrl, width, height, duration }
}
