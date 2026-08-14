'use client'

// MUI Imports
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import DialogActions from '@mui/material/DialogActions'
import DialogContent from '@mui/material/DialogContent'
import DialogTitle from '@mui/material/DialogTitle'
import Typography from '@mui/material/Typography'

// Component Imports
import MediaGrid from '@views/media/MediaGrid'

const pickerTitle = ({ kind, keepOpen, selectedCount }) => {
  if (kind === 'video') return 'Choose a video'
  if (!keepOpen) return 'Choose an image'
  if (selectedCount === 0) return 'Select images for this gallery'

  return `${selectedCount} image${selectedCount === 1 ? '' : 's'} selected — click again to remove`
}

/**
 * Media selection dialog reused wherever a media reference is needed.
 * `keepOpen` supports multi-pick flows (e.g. building a gallery): each click
 * fires onSelect and the dialog stays open until dismissed. Pass
 * `selectedUrls` + `onDeselect` so already-chosen tiles show a checkmark
 * and can be toggled off.
 */
const MediaPicker = ({
  open,
  onClose,
  onSelect,
  kind = 'image',
  keepOpen = false,
  selectedUrls = [],
  onDeselect
}) => (
  <Dialog open={open} onClose={onClose} fullWidth maxWidth='lg'>
    <DialogTitle>{pickerTitle({ kind, keepOpen, selectedCount: selectedUrls.length })}</DialogTitle>
    <DialogContent>
      <MediaGrid
        selectable
        pageSize={18}
        kind={kind}
        selectedUrls={selectedUrls}
        onDeselect={keepOpen ? onDeselect : undefined}
        onSelect={media => {
          onSelect(media)
          if (!keepOpen) onClose()
        }}
      />
    </DialogContent>
    {keepOpen ? (
      <DialogActions className='justify-between pli-6'>
        <Typography variant='body2' color='text.secondary'>
          {selectedUrls.length === 0
            ? 'Click an image to add it. Click again to unselect.'
            : `${selectedUrls.length} in this gallery`}
        </Typography>
        <Button variant='contained' onClick={onClose}>
          Done
        </Button>
      </DialogActions>
    ) : null}
  </Dialog>
)

export default MediaPicker
