'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

// Lib Imports
import { api } from '@/libs/api'
import { PROVIDER_LABELS, parseVideoUrl } from '@/libs/videoProviders'

/**
 * In-app replacement for the old window.prompt flow: paste a YouTube, Vimeo
 * or Facebook URL, see a live preview at the real aspect ratio (resolved
 * server-side, same endpoint the story video panel uses), then insert.
 * `onInsert` receives { provider, videoId, embedUrl, orientation, width?, height? }.
 */
const ExternalVideoDialog = ({ open, onClose, onInsert }) => {
  const [url, setUrl] = useState('')
  const [resolved, setResolved] = useState(null)

  const trimmed = url.trim()
  const parsed = trimmed ? parseVideoUrl(trimmed) : null

  // Fresh state each time the dialog opens.
  useEffect(() => {
    if (open) {
      setUrl('')
      setResolved(null)
    }
  }, [open])

  // Debounced server resolve for real dimensions; the client parse is the fallback.
  useEffect(() => {
    if (!parsed) {
      setResolved(null)

      return undefined
    }

    const current = trimmed

    const timer = setTimeout(() => {
      api
        .get('/stories/embeds/resolve', { params: { url: current } })
        .then(res => setResolved({ url: current, ...res.data }))
        .catch(() => setResolved(null))
    }, 500)

    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [trimmed])

  const preview = resolved && resolved.url === trimmed ? resolved : parsed
  const previewPortrait =
    preview?.width && preview?.height ? preview.height > preview.width : preview?.orientation === 'portrait'
  const previewAspect =
    preview?.width && preview?.height
      ? `${preview.width} / ${preview.height}`
      : previewPortrait
        ? '9 / 16'
        : '16 / 9'

  const handleInsert = () => {
    if (!preview) return

    onInsert(preview)
    onClose()
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle>
        Insert external video
        <Typography variant='body2' color='text.secondary' className='mbs-1'>
          Paste a YouTube, Vimeo or Facebook link — the preview shows how it will appear in the article.
        </Typography>
      </DialogTitle>
      <DialogContent>
        <div className='flex flex-col gap-3 pbs-1'>
          <CustomTextField
            fullWidth
            autoFocus
            label='Video URL'
            placeholder='https://www.youtube.com/watch?v=…'
            value={url}
            onChange={e => setUrl(e.target.value)}
            onKeyDown={e => {
              if (e.key === 'Enter' && parsed) handleInsert()
            }}
          />

          {trimmed ? (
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
                    marginInline: previewPortrait ? 'auto' : undefined,
                    background: '#000'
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
                icon={<i className='tabler-alert-triangle' />}
                label='Unsupported URL — use YouTube, Vimeo or Facebook'
                className='self-start'
              />
            )
          ) : null}
        </div>
      </DialogContent>
      <DialogActions>
        <Button color='secondary' onClick={onClose}>
          Cancel
        </Button>
        <Button variant='contained' onClick={handleInsert} disabled={!parsed}>
          Insert video
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default ExternalVideoDialog
