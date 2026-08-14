'use client'

// React Imports
import { useCallback, useEffect, useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import CardHeader from '@mui/material/CardHeader'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableCell from '@mui/material/TableCell'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import Grid from '@mui/material/Grid'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

// Lib Imports
import { api } from '@/libs/api'

const EMPTY = { name: { en: '', ur: '', ps: '' }, bio: { en: '', ur: '', ps: '' }, slug: '', status: 'active' }

const AuthorsManager = () => {
  const [items, setItems] = useState([])
  const [editing, setEditing] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api.get('/authors')

      setItems(res.data.items)
    } catch {
      toast.error('Failed to load authors')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async () => {
    setSubmitting(true)

    try {
      const payload = {
        name: editing.name,
        bio: editing.bio,
        slug: editing.slug || undefined,
        status: editing.status
      }

      if (editing._id) {
        await api.patch(`/authors/${editing._id}`, payload)
      } else {
        await api.post('/authors', payload)
      }

      toast.success('Author saved')
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save author')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async author => {
    if (!window.confirm(`Delete author "${author.name?.en}"?`)) return

    try {
      await api.delete(`/authors/${author._id}`)
      toast.success('Author deleted')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to delete author')
    }
  }

  return (
    <Card>
      <CardHeader
        title='Authors'
        action={
          <Button
            variant='contained'
            startIcon={<i className='tabler-plus' />}
            onClick={() => setEditing({ ...EMPTY, name: { ...EMPTY.name }, bio: { ...EMPTY.bio } })}
          >
            New Author
          </Button>
        }
      />
      <CardContent>
        <Table size='small'>
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>اردو</TableCell>
              <TableCell>Slug</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align='right'>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map(author => (
              <TableRow key={author._id} hover>
                <TableCell>{author.name?.en}</TableCell>
                <TableCell dir='rtl'>{author.name?.ur || '—'}</TableCell>
                <TableCell>
                  <Chip size='small' variant='tonal' label={author.slug} />
                </TableCell>
                <TableCell>
                  <Chip
                    size='small'
                    variant='tonal'
                    color={author.status === 'active' ? 'success' : 'default'}
                    label={author.status}
                  />
                </TableCell>
                <TableCell align='right'>
                  <IconButton
                    size='small'
                    onClick={() =>
                      setEditing({ ...author, name: { ...author.name }, bio: { ...(author.bio || {}) } })
                    }
                    aria-label='Edit'
                  >
                    <i className='tabler-edit' />
                  </IconButton>
                  <IconButton size='small' color='error' onClick={() => handleDelete(author)} aria-label='Delete'>
                    <i className='tabler-trash' />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth='sm'>
        <DialogTitle>{editing?._id ? 'Edit Author' : 'New Author'}</DialogTitle>
        {editing && (
          <DialogContent>
            <Grid container spacing={4} className='pbs-2'>
              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  label='Name (English)'
                  value={editing.name.en || ''}
                  onChange={e => setEditing(c => ({ ...c, name: { ...c.name, en: e.target.value } }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <CustomTextField
                  fullWidth
                  label='Name (اردو)'
                  value={editing.name.ur || ''}
                  onChange={e => setEditing(c => ({ ...c, name: { ...c.name, ur: e.target.value } }))}
                  slotProps={{ input: { dir: 'rtl' } }}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <CustomTextField
                  fullWidth
                  label='Name (پښتو)'
                  value={editing.name.ps || ''}
                  onChange={e => setEditing(c => ({ ...c, name: { ...c.name, ps: e.target.value } }))}
                  slotProps={{ input: { dir: 'rtl' } }}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  multiline
                  minRows={2}
                  label='Bio (English)'
                  value={editing.bio.en || ''}
                  onChange={e => setEditing(c => ({ ...c, bio: { ...c.bio, en: e.target.value } }))}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  label='Slug'
                  helperText='Leave empty to generate from the English name'
                  value={editing.slug || ''}
                  onChange={e => setEditing(c => ({ ...c, slug: e.target.value }))}
                />
              </Grid>
            </Grid>
          </DialogContent>
        )}
        <DialogActions>
          <Button color='secondary' onClick={() => setEditing(null)}>
            Cancel
          </Button>
          <Button variant='contained' onClick={handleSave} disabled={submitting || !editing?.name?.en}>
            {submitting ? 'Saving…' : 'Save'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default AuthorsManager
