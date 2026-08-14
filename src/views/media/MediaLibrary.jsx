'use client'

// React Imports
import { useRef, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid'
import Tab from '@mui/material/Tab'
import Tabs from '@mui/material/Tabs'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import MediaGrid from '@views/media/MediaGrid'

// Lib Imports
import { api } from '@/libs/api'

const MediaLibrary = () => {
  const [editing, setEditing] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [gridKey, setGridKey] = useState(0)
  const [kind, setKind] = useState('image')
  const imageRef = useRef(null)

  const refreshGrid = () => setGridKey(key => key + 1)

  const handleSave = async () => {
    setSubmitting(true)

    try {
      await api.patch(`/media/${editing._id}`, {
        alt: editing.alt || {},
        caption: editing.caption || {},
        credit: editing.credit || '',
        focalPoint: editing.focalPoint || null
      })

      toast.success('Media updated')
      setEditing(null)
      refreshGrid()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to update media')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async () => {
    if (!window.confirm('Delete this image? Stories using it will block deletion.')) return

    try {
      await api.delete(`/media/${editing._id}`)
      toast.success('Image deleted')
      setEditing(null)
      refreshGrid()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to delete image')
    }
  }

  const handleFocalPointClick = event => {
    const rect = imageRef.current?.getBoundingClientRect()

    if (!rect) return

    const x = Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width))
    const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height))

    setEditing(current => ({ ...current, focalPoint: { x: Number(x.toFixed(3)), y: Number(y.toFixed(3)) } }))
  }

  return (
    <Card>
      <CardHeader title='Media Library' subheader='Files are served from Cloudflare R2; captions and alt text are localized.' />
      <CardContent>
        <Tabs value={kind} onChange={(_event, value) => setKind(value)} className='mbe-4'>
          <Tab value='image' label='Images' icon={<i className='tabler-photo' />} iconPosition='start' />
          <Tab value='video' label='Videos' icon={<i className='tabler-video' />} iconPosition='start' />
        </Tabs>
        <MediaGrid
          key={`${kind}-${gridKey}`}
          kind={kind}
          onSelect={media => setEditing({ ...media, alt: { ...media.alt }, caption: { ...media.caption } })}
        />
      </CardContent>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth='md'>
        <DialogTitle>{editing?.kind === 'video' ? 'Edit Video' : 'Edit Image'}</DialogTitle>
        {editing && (
          <DialogContent>
            <Grid container spacing={5}>
              <Grid size={{ xs: 12, md: 6 }}>
                {editing.kind === 'video' ? (
                  <>
                    <video src={editing.url} controls className='is-full rounded block' />
                    <Typography variant='caption' color='text.secondary'>
                      {editing.width}×{editing.height}, {Math.round((editing.bytes || 0) / 1024 / 1024)} MB
                      {editing.duration ? `, ${Math.round(editing.duration)}s` : ''}
                    </Typography>
                  </>
                ) : (
                  <>
                    <div className='relative inline-block is-full'>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        ref={imageRef}
                        src={editing.url}
                        alt={editing.alt?.en || ''}
                        className='is-full rounded cursor-crosshair block'
                        onClick={handleFocalPointClick}
                      />
                      {editing.focalPoint && (
                        <span
                          aria-hidden
                          className='absolute rounded-full border-2 border-white shadow'
                          style={{
                            insetInlineStart: `calc(${editing.focalPoint.x * 100}% - 10px)`,
                            insetBlockStart: `calc(${editing.focalPoint.y * 100}% - 10px)`,
                            inlineSize: 20,
                            blockSize: 20,
                            background: 'rgba(255,76,81,0.75)'
                          }}
                        />
                      )}
                    </div>
                    <Typography variant='caption' color='text.secondary'>
                      Click the image to set the focal point used for crops. {editing.width}×{editing.height},{' '}
                      {Math.round((editing.bytes || 0) / 1024)} KB
                    </Typography>
                  </>
                )}
              </Grid>
              <Grid size={{ xs: 12, md: 6 }}>
                <Grid container spacing={4}>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      label='Alt text (English)'
                      value={editing.alt?.en || ''}
                      onChange={e => setEditing(c => ({ ...c, alt: { ...c.alt, en: e.target.value } }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      label='Alt text (اردو)'
                      value={editing.alt?.ur || ''}
                      onChange={e => setEditing(c => ({ ...c, alt: { ...c.alt, ur: e.target.value } }))}
                      slotProps={{ input: { dir: 'rtl' } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      label='Alt text (پښتو)'
                      value={editing.alt?.ps || ''}
                      onChange={e => setEditing(c => ({ ...c, alt: { ...c.alt, ps: e.target.value } }))}
                      slotProps={{ input: { dir: 'rtl' } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      label='Caption (English)'
                      value={editing.caption?.en || ''}
                      onChange={e => setEditing(c => ({ ...c, caption: { ...c.caption, en: e.target.value } }))}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      label='Caption (اردو)'
                      value={editing.caption?.ur || ''}
                      onChange={e => setEditing(c => ({ ...c, caption: { ...c.caption, ur: e.target.value } }))}
                      slotProps={{ input: { dir: 'rtl' } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      label='Caption (پښتو)'
                      value={editing.caption?.ps || ''}
                      onChange={e => setEditing(c => ({ ...c, caption: { ...c.caption, ps: e.target.value } }))}
                      slotProps={{ input: { dir: 'rtl' } }}
                    />
                  </Grid>
                  <Grid size={{ xs: 12 }}>
                    <CustomTextField
                      fullWidth
                      label='Credit'
                      value={editing.credit || ''}
                      onChange={e => setEditing(c => ({ ...c, credit: e.target.value }))}
                    />
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions className='justify-between'>
          <Button color='error' variant='tonal' onClick={handleDelete}>
            Delete
          </Button>
          <div className='flex gap-2'>
            <Button color='secondary' onClick={() => setEditing(null)}>
              Cancel
            </Button>
            <Button variant='contained' onClick={handleSave} disabled={submitting}>
              {submitting ? 'Saving…' : 'Save'}
            </Button>
          </div>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default MediaLibrary
