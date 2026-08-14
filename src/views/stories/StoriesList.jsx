'use client'

// React Imports
import { useCallback, useEffect, useMemo, useState } from 'react'

// Next Imports
import { useRouter } from 'next/navigation'

// MUI Imports
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import MenuItem from '@mui/material/MenuItem'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TablePagination from '@mui/material/TablePagination'
import TableRow from '@mui/material/TableRow'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import NewStoryDialog from '@views/stories/NewStoryDialog'

// Lib Imports
import { api } from '@/libs/api'
import { LANGUAGES, STATUS_COLORS, STATUS_LABELS } from '@/configs/editorial'

const StoriesList = () => {
  const router = useRouter()

  const [items, setItems] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(0)
  const [limit, setLimit] = useState(20)
  const [loading, setLoading] = useState(true)
  const [dialogOpen, setDialogOpen] = useState(false)

  // Filters
  const [search, setSearch] = useState('')
  const [language, setLanguage] = useState('')
  const [status, setStatus] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 400)

    return () => clearTimeout(timer)
  }, [search])

  const fetchStories = useCallback(async () => {
    setLoading(true)

    try {
      const params = { page: page + 1, limit }

      if (debouncedSearch) params.search = debouncedSearch
      if (language) params.language = language
      if (status) params.status = status

      const res = await api.get('/stories', { params })

      setItems(res.data.items)
      setTotal(res.data.total)
    } catch {
      toast.error('Failed to load stories')
    } finally {
      setLoading(false)
    }
  }, [page, limit, debouncedSearch, language, status])

  useEffect(() => {
    fetchStories()
  }, [fetchStories])

  const emptyLabel = useMemo(() => {
    if (loading) return 'Loading stories…'

    return debouncedSearch || language || status ? 'No stories match the current filters.' : 'No stories yet. Create your first story.'
  }, [loading, debouncedSearch, language, status])

  return (
    <Card>
      <CardHeader
        title='Stories'
        action={
          <Button variant='contained' startIcon={<i className='tabler-plus' />} onClick={() => setDialogOpen(true)}>
            New Story
          </Button>
        }
      />
      <CardContent>
        <Grid container spacing={4} className='mbe-4'>
          <Grid size={{ xs: 12, sm: 4 }}>
            <CustomTextField
              fullWidth
              placeholder='Search titles…'
              value={search}
              onChange={e => {
                setSearch(e.target.value)
                setPage(0)
              }}
            />
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <CustomTextField
              select
              fullWidth
              value={language}
              onChange={e => {
                setLanguage(e.target.value)
                setPage(0)
              }}
              slotProps={{ select: { displayEmpty: true } }}
            >
              <MenuItem value=''>All languages</MenuItem>
              {LANGUAGES.map(lang => (
                <MenuItem key={lang.code} value={lang.code}>
                  {lang.label}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>
          <Grid size={{ xs: 6, sm: 3 }}>
            <CustomTextField
              select
              fullWidth
              value={status}
              onChange={e => {
                setStatus(e.target.value)
                setPage(0)
              }}
              slotProps={{ select: { displayEmpty: true } }}
            >
              <MenuItem value=''>All statuses</MenuItem>
              {Object.entries(STATUS_LABELS).map(([value, label]) => (
                <MenuItem key={value} value={value}>
                  {label}
                </MenuItem>
              ))}
            </CustomTextField>
          </Grid>
        </Grid>

        <div className='overflow-x-auto'>
          <Table size='small'>
            <TableHead>
              <TableRow>
                <TableCell>Story</TableCell>
                <TableCell>Category</TableCell>
                {LANGUAGES.map(lang => (
                  <TableCell key={lang.code} align='center'>
                    {lang.code.toUpperCase()}
                  </TableCell>
                ))}
                <TableCell>Created</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {items.length === 0 && (
                <TableRow>
                  <TableCell colSpan={4 + LANGUAGES.length}>
                    <Typography className='text-center plb-6'>{emptyLabel}</Typography>
                  </TableCell>
                </TableRow>
              )}
              {items.map(story => {
                const title =
                  story.translations.en?.title || story.translations.ur?.title || story.translations.ps?.title || 'Untitled'

                return (
                  <TableRow
                    key={story.id}
                    hover
                    className='cursor-pointer'
                    onClick={() => router.push(`/stories/${story.id}`)}
                  >
                    <TableCell>
                      <div className='flex items-center gap-2'>
                        {story.breaking && <Chip size='small' color='error' variant='tonal' label='Breaking' />}
                        {story.featured && <Chip size='small' color='primary' variant='tonal' label='Featured' />}
                        <Typography className='font-medium' color='text.primary'>
                          {title}
                        </Typography>
                      </div>
                    </TableCell>
                    <TableCell>{story.category?.name?.en || '—'}</TableCell>
                    {LANGUAGES.map(lang => {
                      const translation = story.translations[lang.code]

                      return (
                        <TableCell key={lang.code} align='center'>
                          {translation ? (
                            <Chip
                              size='small'
                              variant='tonal'
                              color={STATUS_COLORS[translation.status] || 'default'}
                              label={STATUS_LABELS[translation.status] || translation.status}
                            />
                          ) : (
                            <Typography variant='caption' color='text.disabled'>
                              —
                            </Typography>
                          )}
                        </TableCell>
                      )
                    })}
                    <TableCell>
                      <Typography variant='body2'>{new Date(story.createdAt).toLocaleDateString()}</Typography>
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>

        <TablePagination
          component='div'
          count={total}
          page={page}
          rowsPerPage={limit}
          rowsPerPageOptions={[10, 20, 50]}
          onPageChange={(_event, newPage) => setPage(newPage)}
          onRowsPerPageChange={e => {
            setLimit(Number(e.target.value))
            setPage(0)
          }}
        />
      </CardContent>

      <NewStoryDialog
        open={dialogOpen}
        onClose={() => setDialogOpen(false)}
        onCreated={storyId => router.push(`/stories/${storyId}`)}
      />
    </Card>
  )
}

export default StoriesList
