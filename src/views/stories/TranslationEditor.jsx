'use client'

// React Imports
import { useCallback, useEffect, useRef, useState } from 'react'

// MUI Imports
import Accordion from '@mui/material/Accordion'
import AccordionDetails from '@mui/material/AccordionDetails'
import AccordionSummary from '@mui/material/AccordionSummary'
import Alert from '@mui/material/Alert'
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Grid from '@mui/material/Grid'
import Typography from '@mui/material/Typography'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import RichTextEditor from '@components/editorial/RichTextEditor'

// Lib Imports
import { api } from '@/libs/api'
import { useAutosave } from '@/hooks/useAutosave'

const SAVE_STATUS = {
  idle: { label: 'Up to date', color: 'default' },
  dirty: { label: 'Unsaved changes…', color: 'warning' },
  saving: { label: 'Saving…', color: 'info' },
  saved: { label: 'Saved', color: 'success' },
  conflict: { label: 'Conflict — reload required', color: 'error' },
  error: { label: 'Save failed — retrying on next edit', color: 'error' }
}

/**
 * Single-language editor pane with debounced autosave and
 * optimistic-concurrency handling (409 → reload banner).
 */
const TranslationEditor = ({ translation, language, onTranslationChange, onReload, registerSaveNow }) => {
  const [fields, setFields] = useState({
    title: translation.title || '',
    slug: translation.slug || '',
    excerpt: translation.excerpt || '',
    seo: translation.seo || {}
  })

  // Version must survive across autosaves without re-rendering the editor.
  const versionRef = useRef(translation.version)
  const bodyRef = useRef({ html: translation.bodyHtml || '', json: translation.bodyJson || null })

  const save = useCallback(
    async payload => {
      const res = await api.patch(`/translations/${translation._id}`, {
        ...payload,
        version: versionRef.current
      })

      versionRef.current = res.data.version

      if (res.data.slug && res.data.slug !== payload.slug) {
        setFields(current => ({ ...current, slug: res.data.slug }))
      }

      onTranslationChange({ version: res.data.version, title: payload.title })
    },
    [translation._id, onTranslationChange]
  )

  const { status, queueSave, saveNow } = useAutosave(save)

  // Expose the flush to the parent so "Preview" can force-save pending
  // edits before requesting a preview token (saveNow is a no-op when clean).
  useEffect(() => {
    registerSaveNow?.(saveNow)

    return () => registerSaveNow?.(null)
  }, [registerSaveNow, saveNow])

  const isRtl = language.dir === 'rtl'
  const statusMeta = SAVE_STATUS[status] || SAVE_STATUS.idle

  const buildPayload = updatedFields => ({
    title: updatedFields.title,
    slug: updatedFields.slug,
    excerpt: updatedFields.excerpt,
    bodyHtml: bodyRef.current.html,
    bodyJson: bodyRef.current.json,
    seo: updatedFields.seo
  })

  const handleFieldChange = (name, value) => {
    setFields(current => {
      const next = { ...current, [name]: value }

      queueSave(buildPayload(next))

      return next
    })
  }

  const handleSeoChange = (name, value) => {
    setFields(current => {
      const next = { ...current, seo: { ...current.seo, [name]: value } }

      queueSave(buildPayload(next))

      return next
    })
  }

  const handleBodyChange = ({ html, json }) => {
    bodyRef.current = { html, json }
    queueSave(buildPayload(fields))
  }

  const handleManualSave = async () => {
    queueSave(buildPayload(fields))
    await saveNow()
    toast.success('Saved')
  }

  return (
    <Card>
      <CardContent className='flex flex-col gap-5'>
        <div className='flex items-center justify-between flex-wrap gap-2'>
          <Chip size='small' variant='tonal' color={statusMeta.color} label={statusMeta.label} />
          <Button size='small' variant='tonal' onClick={handleManualSave} disabled={status === 'saving' || status === 'conflict'}>
            Save now
          </Button>
        </div>

        {status === 'conflict' && (
          <Alert
            severity='error'
            action={
              <Button color='inherit' size='small' onClick={onReload}>
                Reload latest
              </Button>
            }
          >
            Someone else saved this translation while you were editing. Reload to get the latest version — your unsaved
            changes will be lost.
          </Alert>
        )}

        <Grid container spacing={4}>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label='Headline'
              value={fields.title}
              onChange={e => handleFieldChange('title', e.target.value)}
              slotProps={{ input: { dir: isRtl ? 'rtl' : 'ltr' } }}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              label='Slug (URL)'
              value={fields.slug}
              onChange={e => handleFieldChange('slug', e.target.value)}
              helperText={
                translation.firstPublishedAt
                  ? 'Changing a published slug creates a redirect from the old URL.'
                  : 'Auto-generated from the headline; you can adjust it before publishing.'
              }
              slotProps={{ input: { dir: isRtl ? 'rtl' : 'ltr' } }}
            />
          </Grid>
          <Grid size={{ xs: 12 }}>
            <CustomTextField
              fullWidth
              multiline
              minRows={2}
              label='Excerpt / standfirst'
              value={fields.excerpt}
              onChange={e => handleFieldChange('excerpt', e.target.value)}
              slotProps={{ input: { dir: isRtl ? 'rtl' : 'ltr' } }}
            />
          </Grid>
        </Grid>

        <div>
          <Typography className='mbe-1 font-medium' color='text.primary'>
            Body
          </Typography>
          <RichTextEditor
            value={bodyRef.current.html}
            direction={language.dir}
            language={language.code}
            placeholder={isRtl ? 'یہاں مضمون لکھیں…' : 'Write the story…'}
            onChange={handleBodyChange}
          />
        </div>

        <Accordion>
          <AccordionSummary expandIcon={<i className='tabler-chevron-down' />}>
            <Typography className='font-medium'>SEO &amp; Social</Typography>
          </AccordionSummary>
          <AccordionDetails>
            <Grid container spacing={4}>
              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  label='SEO title'
                  helperText={`${(fields.seo.title || fields.title || '').length}/60 recommended`}
                  value={fields.seo.title || ''}
                  onChange={e => handleSeoChange('title', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12 }}>
                <CustomTextField
                  fullWidth
                  multiline
                  minRows={2}
                  label='Meta description'
                  helperText={`${(fields.seo.description || '').length}/160 recommended`}
                  value={fields.seo.description || ''}
                  onChange={e => handleSeoChange('description', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <CustomTextField
                  fullWidth
                  label='Social title'
                  value={fields.seo.socialTitle || ''}
                  onChange={e => handleSeoChange('socialTitle', e.target.value)}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <CustomTextField
                  fullWidth
                  label='Social description'
                  value={fields.seo.socialDescription || ''}
                  onChange={e => handleSeoChange('socialDescription', e.target.value)}
                />
              </Grid>
            </Grid>
          </AccordionDetails>
        </Accordion>
      </CardContent>
    </Card>
  )
}

export default TranslationEditor
