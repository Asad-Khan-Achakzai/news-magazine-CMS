'use client'

// React Imports
import { useCallback, useEffect, useRef, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import CircularProgress from '@mui/material/CircularProgress'
import TablePagination from '@mui/material/TablePagination'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid'

// Third-party Imports
import classnames from 'classnames'
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

// Lib Imports
import { api } from '@/libs/api'
import { uploadImage, uploadVideo } from '@/libs/mediaUpload'

const formatDuration = seconds => {
  if (!seconds) return null

  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)

  return `${mins}:${String(secs).padStart(2, '0')}`
}

/**
 * Reusable media grid with search + upload.
 * Used by both the Media Library page and the MediaPicker dialog.
 * `kind` filters and uploads either images (default) or videos.
 */
const MediaGrid = ({
  onSelect,
  selectable = false,
  pageSize = 24,
  kind = 'image',
  selectedUrls = [],
  onDeselect
}) => {
  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const fileInputRef = useRef(null)

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400)

    return () => clearTimeout(timer)
  }, [search])

  const load = useCallback(async () => {
    setLoading(true)

    try {
      const params = { page: page + 1, limit: pageSize, kind }

      if (debouncedSearch) params.search = debouncedSearch

      const res = await api.get('/media', { params })

      setItems(res.data.items)
      setTotal(res.data.total)
    } catch {
      toast.error('Failed to load media')
    } finally {
      setLoading(false)
    }
  }, [page, pageSize, debouncedSearch, kind])

  useEffect(() => {
    load()
  }, [load])

  const handleUpload = async event => {
    const files = Array.from(event.target.files || [])

    if (files.length === 0) return

    setUploading(true)

    try {
      for (const file of files) {
        if (kind === 'video') await uploadVideo(file)
        else await uploadImage(file)
      }

      toast.success(`${files.length} ${kind}${files.length > 1 ? 's' : ''} uploaded`)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || err.message || 'Upload failed')
    } finally {
      setUploading(false)

      if (fileInputRef.current) fileInputRef.current.value = ''
    }
  }

  return (
    <div className='flex flex-col gap-4'>
      <div className='flex items-center justify-between flex-wrap gap-3'>
        <CustomTextField
          placeholder='Search alt text, credit…'
          value={search}
          onChange={e => {
            setSearch(e.target.value)
            setPage(0)
          }}
          className='is-[280px]'
        />
        <div>
          <input
            ref={fileInputRef}
            type='file'
            accept={kind === 'video' ? 'video/mp4,video/webm' : 'image/*'}
            multiple={kind !== 'video'}
            hidden
            onChange={handleUpload}
          />
          <Button
            variant='contained'
            startIcon={uploading ? <CircularProgress size={16} color='inherit' /> : <i className='tabler-upload' />}
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
          >
            {uploading ? 'Uploading…' : kind === 'video' ? 'Upload Video' : 'Upload Images'}
          </Button>
        </div>
      </div>

      {loading ? (
        <div className='flex justify-center plb-12'>
          <CircularProgress />
        </div>
      ) : items.length === 0 ? (
        <Typography className='text-center plb-12' color='text.secondary'>
          {debouncedSearch
            ? `No ${kind}s match your search.`
            : `No ${kind}s yet. Upload your first ${kind}.`}
        </Typography>
      ) : (
        <Grid container spacing={3}>
          {items.map(media => {
            const isSelected = selectedUrls.includes(media.url)

            return (
              <Grid key={media._id} size={{ xs: 6, sm: 4, md: 3, lg: 2 }}>
                <button
                  type='button'
                  onClick={() => (isSelected && onDeselect ? onDeselect(media) : onSelect?.(media))}
                  className={classnames(
                    'relative p-0 border rounded overflow-hidden is-full bg-transparent block',
                    { 'border-primary border-2': isSelected }
                  )}
                  style={{ cursor: selectable || onSelect ? 'pointer' : 'default' }}
                  aria-label={media.alt?.en || media.publicId}
                  aria-pressed={onDeselect ? isSelected : undefined}
                >
                  {media.kind === 'video' ? (
                    <video src={media.url} muted preload='metadata' className='is-full bs-[120px] object-cover block' />
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={media.url}
                      alt={media.alt?.en || ''}
                      loading='lazy'
                      className='is-full bs-[120px] object-cover block'
                    />
                  )}
                  {isSelected ? (
                    <span className='absolute top-2 end-2 flex items-center justify-center is-7 bs-7 rounded-full bg-primary text-white shadow-sm pointer-events-none'>
                      <i className='tabler-check text-base' />
                    </span>
                  ) : null}
                  <div className='p-2 text-start'>
                    <Typography variant='caption' className='block truncate'>
                      {media.alt?.en || media.publicId.split('/').pop()}
                    </Typography>
                    <Typography variant='caption' color='text.disabled'>
                      {media.kind === 'video' && media.duration
                        ? `${formatDuration(media.duration)} · ${media.width}×${media.height}`
                        : `${media.width}×${media.height}`}
                    </Typography>
                  </div>
                </button>
              </Grid>
            )
          })}
        </Grid>
      )}

      <TablePagination
        component='div'
        count={total}
        page={page}
        rowsPerPage={pageSize}
        rowsPerPageOptions={[pageSize]}
        onPageChange={(_event, newPage) => setPage(newPage)}
      />
    </div>
  )
}

export default MediaGrid
