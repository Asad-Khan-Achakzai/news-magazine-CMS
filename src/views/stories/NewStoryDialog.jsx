'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Divider from '@mui/material/Divider'
import MenuItem from '@mui/material/MenuItem'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import MediaPicker from '@components/editorial/MediaPicker'
import StoryVideoPanel from '@views/stories/StoryVideoPanel'

// Lib Imports
import { api } from '@/libs/api'
import { parseVideoUrl } from '@/libs/videoProviders'

/**
 * Creates a story (shared metadata) plus its first English translation
 * so the editor always opens with something to write into. Hero media is
 * optional here — it reuses the same MediaPicker / StoryVideoPanel as the
 * editor and lands in the same POST /stories fields.
 */
const NewStoryDialog = ({ open, onClose, onCreated }) => {
  const [title, setTitle] = useState('')
  const [authorId, setAuthorId] = useState('')
  const [categoryId, setCategoryId] = useState('')
  const [authors, setAuthors] = useState([])
  const [categories, setCategories] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [heroImage, setHeroImage] = useState(null)
  const [heroPickerOpen, setHeroPickerOpen] = useState(false)
  const [video, setVideo] = useState(null)

  useEffect(() => {
    if (!open) return

    // Fresh dialog per story.
    setTitle('')
    setHeroImage(null)
    setVideo(null)
    setSubmitting(false)

    Promise.all([api.get('/authors'), api.get('/categories')])
      .then(([authorsRes, categoriesRes]) => {
        setAuthors(authorsRes.data.items)
        setCategories(categoriesRes.data.items)
      })
      .catch(() => toast.error('Failed to load authors/categories'))
  }, [open])

  const handleCreate = async () => {
    if (!title.trim() || !authorId || !categoryId) {
      toast.warning('Title, author and category are required')

      return
    }

    // Same pre-save video checks as the story editor.
    if (video?.type === 'uploaded' && !video.mediaId) {
      toast.error('Choose a video file, or set the video mode back to None')

      return
    }

    if (video?.type === 'external' && !parseVideoUrl(video.url || '')) {
      toast.error('Enter a valid YouTube, Vimeo or Facebook video URL')

      return
    }

    setSubmitting(true)

    try {
      const storyRes = await api.post('/stories', {
        authorId,
        categoryId,
        heroImageId: heroImage?._id || undefined,
        video: video
          ? video.type === 'uploaded'
            ? { type: 'uploaded', mediaId: video.mediaId, posterId: video.posterId || null, title: video.title || undefined }
            : { type: 'external', url: video.url, posterId: video.posterId || null, title: video.title || undefined }
          : undefined
      })

      await api.post(`/stories/${storyRes.data.id}/translations`, { language: 'en', title: title.trim() })

      toast.success('Story created')
      onCreated(storyRes.data.id)
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to create story')
      setSubmitting(false)
    }
  }

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle>New Story</DialogTitle>
      <DialogContent>
        <Grid container spacing={4} className='pbs-2'>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              autoFocus
              label='Working title (English)'
              placeholder='e.g. New study links sleep quality to heart health'
              value={title}
              onChange={e => setTitle(e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField select fullWidth label='Author' value={authorId} onChange={e => setAuthorId(e.target.value)}>
              {authors.map(author => (
                <MenuItem key={author._id} value={author._id}>
                  {author.name?.en}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>
          <Grid size={{ xs: 12, sm: 6 }}>
            <CustomTextField
              select
              fullWidth
              label='Category'
              value={categoryId}
              onChange={e => setCategoryId(e.target.value)}
            >
              {categories.map(category => (
                <MenuItem key={category._id} value={category._id}>
                  {category.name?.en}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Divider>
              <Typography variant='caption' color='text.secondary'>
                Media (optional — can also be added later in the editor)
              </Typography>
            </Divider>
          </Grid>
          <Grid size={{ xs: 12 }}>
            {heroImage ? (
              <div className='flex flex-col gap-2'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={heroImage.url} alt={heroImage.alt?.en || 'Hero image'} className='is-full rounded block' />
                <div className='flex gap-2'>
                  <Button size='small' variant='tonal' onClick={() => setHeroPickerOpen(true)}>
                    Replace hero image
                  </Button>
                  <Button size='small' variant='tonal' color='error' onClick={() => setHeroImage(null)}>
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <Button
                fullWidth
                variant='tonal'
                startIcon={<i className='tabler-photo' />}
                onClick={() => setHeroPickerOpen(true)}
              >
                Choose hero image
              </Button>
            )}
            <MediaPicker open={heroPickerOpen} onClose={() => setHeroPickerOpen(false)} onSelect={setHeroImage} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <StoryVideoPanel value={video} onChange={setVideo} />
          </Grid>
        </Grid>
      </DialogContent>
      <DialogActions>
        <Button color='secondary' onClick={onClose}>
          Cancel
        </Button>
        <Button variant='contained' onClick={handleCreate} disabled={submitting}>
          {submitting ? 'Creating…' : 'Create Story'}
        </Button>
      </DialogActions>
    </Dialog>
  )
}

export default NewStoryDialog
