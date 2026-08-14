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
import MenuItem from '@mui/material/MenuItem'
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

const TagsManager = () => {
  const [items, setItems] = useState([])
  const [editing, setEditing] = useState(null)
  const [mergeSource, setMergeSource] = useState(null)
  const [mergeTargetId, setMergeTargetId] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api.get('/tags')

      setItems(res.data.items)
    } catch {
      toast.error('Failed to load tags')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  const handleSave = async () => {
    setSubmitting(true)

    try {
      const payload = { name: editing.name, slug: editing.slug || undefined }

      if (editing._id) {
        await api.patch(`/tags/${editing._id}`, payload)
      } else {
        await api.post('/tags', payload)
      }

      toast.success('Tag saved')
      setEditing(null)
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to save tag')
    } finally {
      setSubmitting(false)
    }
  }

  const handleMerge = async () => {
    if (!mergeTargetId) return

    setSubmitting(true)

    try {
      await api.post('/tags/merge', { sourceId: mergeSource._id, targetId: mergeTargetId })
      toast.success('Tags merged')
      setMergeSource(null)
      setMergeTargetId('')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to merge tags')
    } finally {
      setSubmitting(false)
    }
  }

  const handleDelete = async tag => {
    if (!window.confirm(`Delete tag "${tag.name?.en}"? It will be removed from all stories.`)) return

    try {
      await api.delete(`/tags/${tag._id}`)
      toast.success('Tag deleted')
      load()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to delete tag')
    }
  }

  return (
    <Card>
      <CardHeader
        title='Tags'
        action={
          <Button
            variant='contained'
            startIcon={<i className='tabler-plus' />}
            onClick={() => setEditing({ name: { en: '', ur: '', ps: '' }, slug: '' })}
          >
            New Tag
          </Button>
        }
      />
      <CardContent>
        <Table size='small'>
          <TableHead>
            <TableRow>
              <TableCell>English</TableCell>
              <TableCell>اردو</TableCell>
              <TableCell>Slug</TableCell>
              <TableCell>Used by</TableCell>
              <TableCell align='right'>Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {items.map(tag => (
              <TableRow key={tag._id} hover>
                <TableCell>{tag.name?.en}</TableCell>
                <TableCell dir='rtl'>{tag.name?.ur || '—'}</TableCell>
                <TableCell>
                  <Chip size='small' variant='tonal' label={tag.slug} />
                </TableCell>
                <TableCell>{tag.usageCount} stories</TableCell>
                <TableCell align='right'>
                  <IconButton size='small' onClick={() => setEditing({ ...tag, name: { ...tag.name } })} aria-label='Edit'>
                    <i className='tabler-edit' />
                  </IconButton>
                  <IconButton size='small' onClick={() => setMergeSource(tag)} aria-label='Merge' title='Merge into another tag'>
                    <i className='tabler-arrows-join' />
                  </IconButton>
                  <IconButton size='small' color='error' onClick={() => handleDelete(tag)} aria-label='Delete'>
                    <i className='tabler-trash' />
                  </IconButton>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </CardContent>

      {/* Create / edit */}
      <Dialog open={Boolean(editing)} onClose={() => setEditing(null)} fullWidth maxWidth='sm'>
        <DialogTitle>{editing?._id ? 'Edit Tag' : 'New Tag'}</DialogTitle>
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

      {/* Merge */}
      <Dialog open={Boolean(mergeSource)} onClose={() => setMergeSource(null)} fullWidth maxWidth='xs'>
        <DialogTitle>Merge &ldquo;{mergeSource?.name?.en}&rdquo; into…</DialogTitle>
        <DialogContent>
          <CustomTextField
            select
            fullWidth
            label='Target tag'
            value={mergeTargetId}
            onChange={e => setMergeTargetId(e.target.value)}
            className='pbs-2'
          >
            {items
              .filter(tag => tag._id !== mergeSource?._id)
              .map(tag => (
                <MenuItem key={tag._id} value={tag._id}>
                  {tag.name?.en}
                </MenuItem>
              ))}
          </CustomTextField>
        </DialogContent>
        <DialogActions>
          <Button color='secondary' onClick={() => setMergeSource(null)}>
            Cancel
          </Button>
          <Button variant='contained' color='warning' onClick={handleMerge} disabled={submitting || !mergeTargetId}>
            {submitting ? 'Merging…' : 'Merge'}
          </Button>
        </DialogActions>
      </Dialog>
    </Card>
  )
}

export default TagsManager
