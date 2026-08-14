'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Chip from '@mui/material/Chip'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Drawer from '@mui/material/Drawer'
import List from '@mui/material/List'
import ListItem from '@mui/material/ListItem'
import ListItemText from '@mui/material/ListItemText'
import Typography from '@mui/material/Typography'

// Third-party Imports
import { toast } from 'react-toastify'

// Component Imports
import CustomTextField from '@core/components/mui/TextField'
import PreviewDialog from '@components/editorial/PreviewDialog'

// Lib Imports
import { api } from '@/libs/api'
import { useAuth } from '@/contexts/AuthContext'
import { STATUS_COLORS, STATUS_LABELS } from '@/configs/editorial'

/** Actions available per current status: [label, toStatus, permission, color] */
const ACTIONS = {
  draft: [
    ['Submit for review', 'in_review', 'articles.edit_own', 'warning'],
    ['Publish now', 'published', 'articles.publish', 'success'],
    ['Schedule…', 'scheduled', 'articles.schedule', 'secondary']
  ],
  in_review: [
    ['Approve', 'approved', 'articles.approve', 'info'],
    ['Send back to draft', 'draft', 'articles.edit_own', 'secondary']
  ],
  approved: [
    ['Publish now', 'published', 'articles.publish', 'success'],
    ['Schedule…', 'scheduled', 'articles.schedule', 'secondary'],
    ['Send back to draft', 'draft', 'articles.edit_own', 'secondary']
  ],
  scheduled: [
    ['Publish now', 'published', 'articles.publish', 'success'],
    ['Cancel schedule', 'draft', 'articles.edit_own', 'secondary']
  ],
  published: [['Archive (unpublish)', 'archived', 'articles.publish', 'error']],
  archived: [['Move to draft', 'draft', 'articles.edit_own', 'secondary']]
}

const WorkflowPanel = ({ translation, onChanged, onBeforePreview }) => {
  const { hasPermission } = useAuth()
  const [busy, setBusy] = useState(false)
  const [scheduleOpen, setScheduleOpen] = useState(false)
  const [scheduledAt, setScheduledAt] = useState('')
  const [correctionOpen, setCorrectionOpen] = useState(false)
  const [correction, setCorrection] = useState({ reason: '', previousText: '', correctedText: '' })
  const [historyOpen, setHistoryOpen] = useState(false)
  const [revisions, setRevisions] = useState([])
  const [previewUrl, setPreviewUrl] = useState(null)

  const status = translation.status
  const actions = (ACTIONS[status] || []).filter(([, , permission]) => {
    // articles.edit satisfies edit_own checks server-side too.
    return hasPermission(permission) || (permission === 'articles.edit_own' && hasPermission('articles.edit'))
  })

  const transition = async (toStatus, extra = {}) => {
    setBusy(true)

    try {
      const res = await api.post(`/translations/${translation._id}/transition`, { toStatus, ...extra })

      toast.success(`Status changed to ${STATUS_LABELS[res.data.status] || res.data.status}`)
      onChanged()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Transition failed')
    } finally {
      setBusy(false)
      setScheduleOpen(false)
    }
  }

  const handleAction = (toStatus, label) => {
    if (toStatus === 'scheduled') {
      setScheduleOpen(true)

      return
    }

    if (toStatus === 'archived' && !window.confirm('Unpublish this article? It will disappear from the website.')) return

    transition(toStatus)
  }

  const submitCorrection = async () => {
    try {
      await api.post(`/translations/${translation._id}/corrections`, {
        reason: correction.reason,
        previousText: correction.previousText || undefined,
        correctedText: correction.correctedText || undefined
      })

      toast.success('Correction recorded')
      setCorrectionOpen(false)
      setCorrection({ reason: '', previousText: '', correctedText: '' })
      onChanged()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to record correction')
    }
  }

  const openPreview = async () => {
    setBusy(true)

    try {
      // Autosave debounces 3s — flush any pending edit first so the preview
      // always shows exactly what's in the editor right now.
      await onBeforePreview?.()

      const res = await api.post(`/translations/${translation._id}/preview`)
      const websiteUrl = process.env.NEXT_PUBLIC_WEBSITE_URL || 'http://localhost:3000'

      setPreviewUrl(`${websiteUrl}${res.data.path}`)
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to create preview link')
    } finally {
      setBusy(false)
    }
  }

  const openHistory = async () => {
    setHistoryOpen(true)

    try {
      const res = await api.get(`/translations/${translation._id}/revisions`)

      setRevisions(res.data.items)
    } catch {
      toast.error('Failed to load revisions')
    }
  }

  const restoreRevision = async revision => {
    if (!window.confirm(`Restore content from revision ${revision.version}?`)) return

    try {
      await api.post(`/translations/${translation._id}/revisions/${revision.version}/restore`)
      toast.success('Revision restored')
      setHistoryOpen(false)
      onChanged()
    } catch (err) {
      toast.error(err.response?.data?.error?.message || 'Failed to restore revision')
    }
  }

  return (
    <Card className='mbe-6'>
      <CardContent className='flex flex-col gap-4'>
        <div className='flex items-center justify-between flex-wrap gap-2'>
          <div className='flex items-center gap-2'>
            <Typography className='font-medium' color='text.primary'>
              Workflow
            </Typography>
            <Chip size='small' variant='tonal' color={STATUS_COLORS[status]} label={STATUS_LABELS[status] || status} />
            {translation.scheduledAt && status === 'scheduled' && (
              <Typography variant='caption'>for {new Date(translation.scheduledAt).toLocaleString()}</Typography>
            )}
            {translation.publishedAt && status === 'published' && (
              <Typography variant='caption'>since {new Date(translation.publishedAt).toLocaleString()}</Typography>
            )}
          </div>
          <div className='flex gap-2'>
            <Button size='small' variant='tonal' color='primary' onClick={openPreview} disabled={busy}>
              Preview
            </Button>
            <Button size='small' variant='tonal' color='secondary' onClick={openHistory}>
              History
            </Button>
            {status === 'published' && (
              <Button size='small' variant='tonal' color='warning' onClick={() => setCorrectionOpen(true)}>
                Add correction
              </Button>
            )}
          </div>
        </div>

        <div className='flex flex-wrap gap-2'>
          {actions.length === 0 && (
            <Typography variant='body2' color='text.secondary'>
              No workflow actions available for your role at this stage.
            </Typography>
          )}
          {actions.map(([label, toStatus, , color]) => (
            <Button key={label} size='small' variant='contained' color={color} disabled={busy} onClick={() => handleAction(toStatus, label)}>
              {label}
            </Button>
          ))}
        </div>
      </CardContent>

      {/* Responsive in-CMS preview (real website renderer in an iframe) */}
      <PreviewDialog open={Boolean(previewUrl)} url={previewUrl} onClose={() => setPreviewUrl(null)} />

      {/* Schedule dialog */}
      <Dialog open={scheduleOpen} onClose={() => setScheduleOpen(false)} fullWidth maxWidth='xs'>
        <DialogTitle>Schedule publication</DialogTitle>
        <DialogContent>
          <CustomTextField
            fullWidth
            type='datetime-local'
            label='Publish at'
            value={scheduledAt}
            onChange={e => setScheduledAt(e.target.value)}
            className='pbs-2'
            slotProps={{ inputLabel: { shrink: true } }}
          />
        </DialogContent>
        <DialogActions>
          <Button color='secondary' onClick={() => setScheduleOpen(false)}>
            Cancel
          </Button>
          <Button
            variant='contained'
            disabled={!scheduledAt}
            onClick={() => transition('scheduled', { scheduledAt: new Date(scheduledAt).toISOString() })}
          >
            Schedule
          </Button>
        </DialogActions>
      </Dialog>

      {/* Correction dialog */}
      <Dialog open={correctionOpen} onClose={() => setCorrectionOpen(false)} fullWidth maxWidth='sm'>
        <DialogTitle>Record a correction</DialogTitle>
        <DialogContent className='flex flex-col gap-4'>
          <Typography variant='body2' color='text.secondary'>
            Corrections are shown publicly on the article for transparency.
          </Typography>
          <CustomTextField
            fullWidth
            multiline
            minRows={2}
            label='Reason (public)'
            value={correction.reason}
            onChange={e => setCorrection(c => ({ ...c, reason: e.target.value }))}
          />
          <CustomTextField
            fullWidth
            label='Previous text (internal)'
            value={correction.previousText}
            onChange={e => setCorrection(c => ({ ...c, previousText: e.target.value }))}
          />
          <CustomTextField
            fullWidth
            label='Corrected text (internal)'
            value={correction.correctedText}
            onChange={e => setCorrection(c => ({ ...c, correctedText: e.target.value }))}
          />
        </DialogContent>
        <DialogActions>
          <Button color='secondary' onClick={() => setCorrectionOpen(false)}>
            Cancel
          </Button>
          <Button variant='contained' color='warning' disabled={correction.reason.length < 3} onClick={submitCorrection}>
            Record correction
          </Button>
        </DialogActions>
      </Dialog>

      {/* Revision history */}
      <Drawer anchor='right' open={historyOpen} onClose={() => setHistoryOpen(false)}>
        <div className='is-[360px] p-5'>
          <Typography variant='h5' className='mbe-4'>
            Revision history
          </Typography>
          <List>
            {revisions.length === 0 && <Typography color='text.secondary'>No revisions yet.</Typography>}
            {revisions.map(revision => (
              <ListItem
                key={revision._id}
                divider
                secondaryAction={
                  <Button size='small' variant='tonal' onClick={() => restoreRevision(revision)}>
                    Restore
                  </Button>
                }
              >
                <ListItemText
                  primary={`v${revision.version} — ${revision.changeSummary || 'Edit'}`}
                  secondary={`${revision.userId?.name || 'Unknown'} · ${new Date(revision.createdAt).toLocaleString()}`}
                />
              </ListItem>
            ))}
          </List>
        </div>
      </Drawer>
    </Card>
  )
}

export default WorkflowPanel
