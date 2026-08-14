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

const EMPTY = { name: { en: '', ur: '', ps: '' }, slug: '', order: 0 }

const CategoriesManager = () => {
  const [items, setItems] = useState([])
  const [editing, setEditing] = useState(null) // null | { ...category } | EMPTY for new
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api.get('/categories')

      setItems(res.data.items)
    } catch {
      toast.error('Failed to load categories')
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
        slug: editing.slug || undefined,
        order: Number(editing.order) || 0
      }

      if (editing._id) {
        await api.patch(`/categories/${editing._id}`, payload)
      } else {
        await api.post('/categories', payload)
      }

      toast.success('Category saved')
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save category')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async category => {
    if (!window.confirm(`Delete category "${category.name?.en}"?`)) return

    try {
      await api.delete(`/categories/${category._id}`)
      toast.success('Category deleted')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to delete category')
    }
  }

  return (
    <Card>
      <CardHeader
        title='Categories'
        action={
          <Button variant='contained' startIcon={<i className='tabler-plus' />} onClick={() => setEditing({ ...EMPTY })}>
            New Category
          </Button>
        }
      />
      <CardContent>
        <Table size='small'>
          <TableHead>
            <TableRow>
              <TableCell>English</TableCell>
              <TableCell>اردو</TableCell>
              <TableCell>پښتو</TableCell>
              <TableCell>Slug</TableCell>
              <TableCell>Order</TableCell>
              <TableCell align='right'>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map(category => (
              <TableRow key={category._id} hover>
                <TableCell>{category.name?.en}</TableCell>
                <TableCell dir='rtl'>{category.name?.ur || '—'}</TableCell>
                <TableCell dir='rtl'>{category.name?.ps || '—'}</TableCell>
                <TableCell>
                  <Chip size='small' variant='tonal' label={category.slug} />
                </TableCell>
                <TableCell>{category.order}</TableCell>
                <TableCell align='right'>
                  <IconButton size='small' onClick={() => setEditing({ ...category, name: { ...category.name } })} aria-label='Edit'>
                    <i className='tabler-edit' />
                  </IconButton>
                  <IconButton size='small' color='error' onClick={() => handleDelete(category)} aria-label='Delete'>
                    <i className='tabler-trash' />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth='sm'>
        <DialogTitle>{editing?._id ? 'Edit Category' : 'New Category'}</DialogTitle>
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
              <Grid size={{ xs: 12, sm: 8 }}>
                <CustomTextField
                  fullWidth
                  label='Slug'
                  helperText='Leave empty to generate from the English name'
                  value={editing.slug || ''}
                  onChange={e => setEditing(c => ({ ...c, slug: e.target.value }))}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 4 }}>
                <CustomTextField
                  fullWidth
                  type='number'
                  label='Order'
                  value={editing.order ?? 0}
                  onChange={e => setEditing(c => ({ ...c, order: e.target.value }))}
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

export default CategoriesManager
