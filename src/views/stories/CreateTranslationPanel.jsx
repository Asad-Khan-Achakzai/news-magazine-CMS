'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Typography from '@mui/material/Typography'
import Grid from '@mui/material/Grid'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'

// Lib Imports
import { api } from '@/libs/api'

/**
 * Empty-state pane for a language that has no translation yet.
 * Shows the English source as reference so translators start in context.
 */
const CreateTranslationPanel = ({ storyId, language, sourceTranslation, onCreated }) => {
  const [title, setTitle] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const isRtl = language.dir === 'rtl'

  const handleCreate = async () => {
    if (!title.trim()) {
      toast.warning('Enter the translated headline first')

      return
    }

    setSubmitting(true)

    try {
      const res = await api.post(`/stories/${storyId}/translations`, {
        language: language.code,
        title: title.trim()
      })

      const full = await api.get(`/translations/${res.data.id}`)

      toast.success(`${language.label} translation created`)
      onCreated(full.data.translation)
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to create translation')
      setSubmitting(false)
    }
  }

  return (
    <Card>
      <CardContent className='flex flex-col gap-5'>
        <div>
          <Typography variant='h5' className='mbe-1'>
            No {language.label} version yet
          </Typography>
          <Typography color='text.secondary'>
            Create the {language.label} translation of this story. It starts as an independent draft with its own URL,
            status and publish schedule.
          </Typography>
        </div>

        {sourceTranslation && (
          <div className='p-4 rounded bg-actionHover'>
            <Typography variant='caption' color='text.secondary'>
              English source headline
            </Typography>
            <Typography className='font-medium' color='text.primary'>
              {sourceTranslation.title}
            </Typography>
            {sourceTranslation.excerpt && <Typography variant='body2'>{sourceTranslation.excerpt}</Typography>}
          </div>
        )}

        <Grid container spacing={4}>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label={`Headline (${language.label})`}
              value={title}
              onChange={e => setTitle(e.target.value)}
              slotProps={{ input: { dir: isRtl ? 'rtl' : 'ltr' } }}
            />
          </Grid>
        </Grid>

        <div>
          <Button variant='contained' onClick={handleCreate} disabled={submitting}>
            {submitting ? 'Creating…' : `Create ${language.label} draft`}
          </Button>
        </div>
      </CardContent>
    </Card>
  )
}

export default CreateTranslationPanel
