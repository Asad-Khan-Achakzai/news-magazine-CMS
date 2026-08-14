'use client'

// React Imports
import { useEffect, useState } from 'react'

// MUI Imports
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import List from '@mui/material/List'
import ListItemButton from '@mui/material/ListItemButton'
import ListItemText from '@mui/material/ListItemText'
import Typography from '@mui/material/Typography'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

// Lib Imports
import { api } from '@/libs/api'

/** Searches PUBLISHED translations in one language for homepage slots. */
const ArticlePicker = ({ open, onClose, onSelect, language }) => {
  const [search, setSearch] = useState('')
  const [items, setItems] = useState([])

  useEffect(() => {
    if (!open) return

    const timer = setTimeout(async () => {
      try {
        const res = await api.get('/translations', {
          params: { language, status: 'published', search: search || undefined }
        })

        setItems(res.data.items)
      } catch {
        setItems([])
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [open, search, language])

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth='sm'>
      <DialogTitle>Choose a published article</DialogTitle>
      <DialogContent className='flex flex-col gap-3'>
        <CustomTextField
          fullWidth
          autoFocus
          placeholder='Search headlines…'
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
        <List>
          {items.length === 0 && (
            <Typography color='text.secondary' className='plb-4 text-center'>
              No published articles found.
            </Typography>
          )}
          {items.map(item => (
            <ListItemButton
              key={item._id}
              onClick={() => {
                onSelect(item)
                onClose()
              }}
            >
              <ListItemText
                primary={item.title}
                secondary={item.publishedAt ? new Date(item.publishedAt).toLocaleString() : ''}
              />
              <Chip size='small' variant='tonal' label={item.language} />
            </ListItemButton>
          ))}
        </List>
      </DialogContent>
    </Dialog>
  )
}

export default ArticlePicker
