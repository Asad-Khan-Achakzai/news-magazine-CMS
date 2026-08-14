'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid'
import MenuItem from '@mui/material/MenuItem'
import Switch from '@mui/material/Switch'
import FormControlLabel from '@mui/material/FormControlLabel'
import Autocomplete from '@mui/material/Autocomplete'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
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

/** Populated story.video → the flat form shape StoryVideoPanel edits. */
const videoToForm = video => {
  if (!video?.type) return null

  const poster = video.posterId && typeof video.posterId === 'object' ? video.posterId : null

  if (video.type === 'uploaded') {
    const media = video.mediaId && typeof video.mediaId === 'object' ? video.mediaId : null

    return {
      type: 'uploaded',
      mediaId: media?._id || video.mediaId || null,
      mediaUrl: media?.url || '',
      mediaWidth: media?.width || null,
      mediaHeight: media?.height || null,
      mediaDuration: media?.duration || null,
      posterId: poster?._id || video.posterId || null,
      posterUrl: poster?.url || '',
      title: video.title || ''
    }
  }

  return {
    type: 'external',
    url: video.originalUrl || '',
    posterId: poster?._id || video.posterId || null,
    posterUrl: poster?.url || '',
    title: video.title || ''
  }
}

const REGIONS = [
  { value: '', label: 'None' },
  { value: 'pakistan', label: 'Pakistan' },
  { value: 'world', label: 'World' },
  { value: 'south-asia', label: 'South Asia' },
  { value: 'middle-east', label: 'Middle East' }
]

/** Semantic hero presentations — the website decides the actual rendering. */
const HERO_LAYOUTS = [
  { value: 'standard', icon: 'tabler-layout-align-center', label: 'Standard', hint: 'Column width' },
  { value: 'large', icon: 'tabler-viewport-wide', label: 'Large', hint: 'Wide breakout' },
  { value: 'full', icon: 'tabler-arrows-horizontal', label: 'Full', hint: 'Edge-to-edge band' }
]

/** Best-available title from a story-list item's translations map. */
const listItemTitle = item => {
  const t = item.translations || {}

  return t.en?.title || t.ur?.title || t.ps?.title || 'Untitled'
}

/** Story-level metadata shared by all languages. Explicit save with version guard. */
const SharedSettings = ({ story, onStoryChange, onReload }) => {
  const [authors, setAuthors] = useState([])
  const [categories, setCategories] = useState([])
  const [tags, setTags] = useState([])
  const [saving, setSaving] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [heroImage, setHeroImage] = useState(story.heroImageId && typeof story.heroImageId === 'object' ? story.heroImageId : null)
  const [video, setVideo] = useState(() => videoToForm(story.video))

  const [form, setForm] = useState({
    authorId: story.authorId?._id || story.authorId || '',
    categoryId: story.categoryId?._id || story.categoryId || '',
    tagIds: (story.tagIds || []).map(String),
    featured: Boolean(story.featured),
    breaking: Boolean(story.breaking),
    source: story.source || '',
    imageCredit: story.imageCredit || '',
    region: story.region || '',
    editorialNotes: story.editorialNotes || '',
    heroImageId: story.heroImageId?._id || story.heroImageId || null,
    heroLayout: story.heroLayout || 'standard'
  })

  // Curated related stories: [{ id, title }], max 4, shown ahead of auto-related.
  const [related, setRelated] = useState([])
  const [relatedOptions, setRelatedOptions] = useState([])
  const [relatedSearch, setRelatedSearch] = useState('')

  useEffect(() => {
    Promise.all([api.get('/authors'), api.get('/categories'), api.get('/tags')])
      .then(([authorsRes, categoriesRes, tagsRes]) => {
        setAuthors(authorsRes.data.items)
        setCategories(categoriesRes.data.items)
        setTags(tagsRes.data.items)
      })
      .catch(() => toast.error('Failed to load editorial lists'))
  }, [])

  // Resolve the saved related-story ids to titles for the picker chips.
  useEffect(() => {
    const ids = (story.relatedStoryIds || []).map(String)

    if (!ids.length) return

    Promise.all(
      ids.map(id =>
        api
          .get(`/stories/${id}`)
          .then(res => {
            const translations = res.data.translations || {}
            const title =
              translations.en?.title || translations.ur?.title || translations.ps?.title || 'Untitled'

            return { id, title }
          })
          .catch(() => null)
      )
    ).then(items => setRelated(items.filter(Boolean)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Debounced story search for the related-stories picker.
  useEffect(() => {
    const term = relatedSearch.trim()

    if (!term) {
      setRelatedOptions([])

      return
    }

    const timer = setTimeout(() => {
      api
        .get('/stories', { params: { search: term, limit: 10 } })
        .then(res =>
          setRelatedOptions(
            res.data.items
              .filter(item => item.id !== story.id)
              .map(item => ({ id: item.id, title: listItemTitle(item) }))
          )
        )
        .catch(() => setRelatedOptions([]))
    }, 300)

    return () => clearTimeout(timer)
  }, [relatedSearch, story.id])

  const setField = (name, value) => setForm(current => ({ ...current, [name]: value }))

  const handleSave = async () => {
    // Catch invalid video input before hitting the API.
    if (video?.type === 'uploaded' && !video.mediaId) {
      toast.error('Choose a video file, or set the video mode back to None')

      return
    }

    if (video?.type === 'external' && !parseVideoUrl(video.url || '')) {
      toast.error('Enter a valid YouTube, Vimeo or Facebook video URL')

      return
    }

    setSaving(true)

    try {
      const payload = {
        version: story.version,
        authorId: form.authorId,
        categoryId: form.categoryId,
        tagIds: form.tagIds,
        featured: form.featured,
        breaking: form.breaking,
        source: form.source || undefined,
        imageCredit: form.imageCredit || undefined,
        region: form.region || null,
        editorialNotes: form.editorialNotes || undefined,
        heroImageId: form.heroImageId || null,
        heroLayout: form.heroLayout,
        relatedStoryIds: related.map(item => item.id),
        video: video
          ? video.type === 'uploaded'
            ? { type: 'uploaded', mediaId: video.mediaId, posterId: video.posterId || null, title: video.title || undefined }
            : { type: 'external', url: video.url, posterId: video.posterId || null, title: video.title || undefined }
          : null
      }

      const res = await api.patch(`/stories/${story.id}`, payload)

      onStoryChange({ ...story, ...payload, version: res.data.version })
      toast.success('Story settings saved')
    } catch (err) {
      if (err.response?.status === 409) {
        toast.error('Someone else updated this story. Reloading the latest version.')
        onReload()
      } else {
        toast.error(err.response?.data?.error?.message || 'Failed to save story settings')
      }
    } finally {
      setSaving(false)
    }
  }

  return (
    <Card>
      <CardHeader title='Story Settings' subheader='Shared across all languages' />
      <CardContent>
        <Grid container spacing={4}>
          <Grid size={{ xs: 12 }}>
            {heroImage ? (
              <div className='flex flex-col gap-2'>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={heroImage.url}
                  alt={heroImage.alt?.en || 'Hero image'}
                  className='is-full rounded block'
                />
                <div className='flex gap-2'>
                  <Button size='small' variant='tonal' onClick={() => setPickerOpen(true)}>
                    Replace hero image
                  </Button>
                  <Button
                    size='small'
                    variant='tonal'
                    color='error'
                    onClick={() => {
                      setHeroImage(null)
                      setField('heroImageId', null)
                    }}
                  >
                    Remove
                  </Button>
                </div>
              </div>
            ) : (
              <Button fullWidth variant='tonal' startIcon={<i className='tabler-photo' />} onClick={() => setPickerOpen(true)}>
                Choose hero image
              </Button>
            )}
            <MediaPicker
              open={pickerOpen}
              onClose={() => setPickerOpen(false)}
              onSelect={media => {
                setHeroImage(media)
                setField('heroImageId', media._id)
              }}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Typography variant='body2' color='text.secondary' className='mbe-1'>
              Hero layout
            </Typography>
            <ToggleButtonGroup
              exclusive
              fullWidth
              size='small'
              value={form.heroLayout}
              onChange={(_event, next) => {
                if (next) setField('heroLayout', next)
              }}
              aria-label='Hero layout'
            >
              {HERO_LAYOUTS.map(option => (
                <ToggleButton key={option.value} value={option.value} aria-label={option.label} title={option.hint}>
                  <div className='flex flex-col items-center gap-0.5'>
                    <i className={`${option.icon} text-xl`} />
                    <span className='text-xs'>{option.label}</span>
                  </div>
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <StoryVideoPanel value={video} onChange={setVideo} />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Autocomplete
              multiple
              options={relatedOptions}
              getOptionLabel={option => option.title}
              isOptionEqualToValue={(option, selected) => option.id === selected.id}
              filterOptions={options => options.filter(option => !related.some(item => item.id === option.id))}
              value={related}
              onChange={(_event, value) => {
                if (value.length > 4) {
                  toast.info('Up to 4 related stories can be curated')

                  return
                }

                setRelated(value)
              }}
              inputValue={relatedSearch}
              onInputChange={(_event, value) => setRelatedSearch(value)}
              noOptionsText={relatedSearch.trim() ? 'No stories found' : 'Type to search stories'}
              renderInput={params => (
                <CustomTextField
                  {...params}
                  label='Related stories (curated)'
                  placeholder='Search stories…'
                  helperText='Shown ahead of automatic related stories. Max 4.'
                />
              )}
              renderValue={(selected, getItemProps) =>
                selected.map((option, index) => (
                  <Chip {...getItemProps({ index })} key={option.id} size='small' label={option.title} />
                ))
              }
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField select fullWidth label='Author' value={form.authorId} onChange={e => setField('authorId', e.target.value)}>
              {authors.map(author => (
                <MenuItem key={author._id} value={author._id}>
                  {author.name?.en}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              select
              fullWidth
              label='Category'
              value={form.categoryId}
              onChange={e => setField('categoryId', e.target.value)}
            >
              {categories.map(category => (
                <MenuItem key={category._id} value={category._id}>
                  {category.name?.en}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Autocomplete
              multiple
              options={tags}
              getOptionLabel={option => option.name?.en || ''}
              value={tags.filter(tag => form.tagIds.includes(String(tag._id)))}
              onChange={(_event, value) =>
                setField(
                  'tagIds',
                  value.map(tag => String(tag._id))
                )
              }
              renderInput={params => <CustomTextField {...params} label='Tags' placeholder='Add tags' />}
              renderValue={(selected, getItemProps) =>
                selected.map((option, index) => (
                  <Chip {...getItemProps({ index })} key={option._id} size='small' label={option.name?.en} />
                ))
              }
            />
          </Grid>
          <Grid size={{ xs: 6 }}>
            <FormControlLabel
              control={<Switch checked={form.featured} onChange={e => setField('featured', e.target.checked)} />}
              label='Featured'
            />
          </Grid>
          <Grid size={{ xs: 6 }}>
            <FormControlLabel
              control={<Switch checked={form.breaking} onChange={e => setField('breaking', e.target.checked)} />}
              label='Breaking'
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField select fullWidth label='Region' value={form.region} onChange={e => setField('region', e.target.value)}>
              {REGIONS.map(region => (
                <MenuItem key={region.value} value={region.value}>
                  {region.label}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label='Source'
              placeholder='e.g. Reuters, WHO report'
              value={form.source}
              onChange={e => setField('source', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label='Image credit'
              value={form.imageCredit}
              onChange={e => setField('imageCredit', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={2}
              label='Editorial notes (internal)'
              value={form.editorialNotes}
              onChange={e => setField('editorialNotes', e.target.value)}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <Button fullWidth variant='contained' onClick={handleSave} disabled={saving}>
              {saving ? 'Saving…' : 'Save Settings'}
            </Button>
          </Grid>
        </Grid>
      </CardContent>
    </Card>
  )
}

export default SharedSettings
