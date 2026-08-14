'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Typography from '@mui/material/Typography'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import MediaPicker from '@components/editorial/MediaPicker'

// Lib Imports
import { api } from '@/libs/api'
import { PROVIDER_LABELS, parseVideoUrl } from '@/libs/videoProviders'

/** 95 → "1:35"; 45 → "45s" */
const formatDuration = seconds => {
  const total = Math.round(seconds)

  if (total < 60) return `${total}s`

  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, '0')}`
}

/**
 * Story video editor: none / uploaded MP4 (R2) / external platform URL.
 * The URL is parsed client-side for instant feedback, then resolved against
 * the backend (which fetches the video's real dimensions) so the preview
 * matches the shape the public site will render.
 */
const StoryVideoPanel = ({ value, onChange }) => {
  const [videoPickerOpen, setVideoPickerOpen] = useState(false)
  const [posterPickerOpen, setPosterPickerOpen] = useState(false)
  const [resolved, setResolved] = useState(null)

  const mode = value?.type || 'none'
  const parsed = value?.type === 'external' && value.url ? parseVideoUrl(value.url) : null

  useEffect(() => {
    if (!parsed) {
      setResolved(null)

      return undefined
    }

    const url = value.url

    const timer = setTimeout(() => {
      api
        .get('/stories/embeds/resolve', { params: { url } })
        .then(res => setResolved({ url, ...res.data }))
        .catch(() => setResolved(null))
    }, 600)

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value?.url])

  // Server-resolved data (real dimensions) wins over the client-side guess.
  const preview = resolved && resolved.url === value?.url ? resolved : parsed
  const previewPortrait =
    preview?.width && preview?.height ? preview.height > preview.width : preview?.orientation === 'portrait'
  const previewAspect =
    preview?.width && preview?.height
      ? `${preview.width} / ${preview.height}`
      : previewPortrait
        ? '9 / 16'
        : '16 / 9'

  const setMode = (_event, nextMode) => {
    if (nextMode === null) return

    if (nextMode === 'none') onChange(null)
    else if (nextMode === 'uploaded') onChange({ type: 'uploaded', mediaId: null, mediaUrl: '', posterId: null, posterUrl: '', title: value?.title || '' })
    else onChange({ type: 'external', url: '', posterId: null, posterUrl: '', title: value?.title || '' })
  }

  const patch = changes => onChange({ ...value, ...changes })

  return (
    <div className='flex flex-col gap-3'>
      <Typography variant='subtitle2'>Story video</Typography>

      <ToggleButtonGroup exclusive size='small' value={mode} onChange={setMode} fullWidth>
        <ToggleButton value='none'>None</ToggleButton>
        <ToggleButton value='uploaded'>Uploaded</ToggleButton>
        <ToggleButton value='external'>External</ToggleButton>
      </ToggleButtonGroup>

      {mode === 'uploaded' && (
        <>
          {value?.mediaUrl ? (
            <>
              <video src={value.mediaUrl} controls className='is-full rounded block' />
              {value.mediaWidth || value.mediaDuration ? (
                <Chip
                  size='small'
                  variant='tonal'
                  icon={<i className='tabler-movie' />}
                  label={[
                    value.mediaWidth && value.mediaHeight ? `${value.mediaWidth}×${value.mediaHeight}` : null,
                    value.mediaDuration ? formatDuration(value.mediaDuration) : null
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  className='self-start'
                />
              ) : null}
            </>
          ) : null}
          <Button
            fullWidth
            variant='tonal'
            startIcon={<i className='tabler-video' />}
            onClick={() => setVideoPickerOpen(true)}
          >
            {value?.mediaId ? 'Replace video' : 'Choose video'}
          </Button>
          <MediaPicker
            open={videoPickerOpen}
            kind='video'
            onClose={() => setVideoPickerOpen(false)}
            onSelect={media =>
              patch({
                mediaId: media._id,
                mediaUrl: media.url,
                mediaWidth: media.width || null,
                mediaHeight: media.height || null,
                mediaDuration: media.duration || null
              })
            }
          />
        </>
      )}

      {mode === 'external' && (
        <>
          <CustomTextField
            fullWidth
            label='Video URL'
            placeholder='https://www.youtube.com/watch?v=…'
            value={value?.url || ''}
            onChange={e => patch({ url: e.target.value })}
          />
          {value?.url ? (
            parsed ? (
              <>
                <Chip
                  size='small'
                  color='success'
                  variant='tonal'
                  icon={<i className='tabler-video' />}
                  label={`${PROVIDER_LABELS[parsed.provider]} · ${parsed.videoId}`}
                  className='self-start'
                />
                <div
                  className='rounded overflow-hidden'
                  style={{
                    aspectRatio: previewAspect,
                    inlineSize: previewPortrait ? 'min(100%, 240px)' : '100%',
                    marginInline: previewPortrait ? 'auto' : undefined
                  }}
                >
                  <iframe
                    src={preview.embedUrl}
                    title='Video preview'
                    className='is-full bs-full border-0 block'
                    allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
                    allowFullScreen
                  />
                </div>
              </>
            ) : (
              <Chip
                size='small'
                color='warning'
                variant='tonal'
                label='Unsupported URL — use YouTube, Vimeo or Facebook'
                className='self-start'
              />
            )
          ) : null}
        </>
      )}

      {mode !== 'none' && (
        <>
          <CustomTextField
            fullWidth
            label='Video title (optional)'
            value={value?.title || ''}
            onChange={e => patch({ title: e.target.value })}
          />

          <div className='flex items-center gap-3'>
            {value?.posterUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={value.posterUrl} alt='Poster' className='rounded object-cover' style={{ inlineSize: 96, blockSize: 54 }} />
            ) : null}
            <Button size='small' variant='tonal' onClick={() => setPosterPickerOpen(true)}>
              {value?.posterId ? 'Replace poster' : 'Choose poster (optional)'}
            </Button>
            {value?.posterId ? (
              <Button size='small' variant='tonal' color='error' onClick={() => patch({ posterId: null, posterUrl: '' })}>
                Remove
              </Button>
            ) : null}
          </div>
          <MediaPicker
            open={posterPickerOpen}
            onClose={() => setPosterPickerOpen(false)}
            onSelect={media => patch({ posterId: media._id, posterUrl: media.url })}
          />
        </>
      )}
    </div>
  )
}

export default StoryVideoPanel
