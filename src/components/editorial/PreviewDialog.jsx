'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import AppBar from '@mui/material/AppBar'
import Button from '@mui/material/Button'
import Dialog from '@mui/material/Dialog'
import IconButton from '@mui/material/IconButton'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Toolbar from '@mui/material/Toolbar'
import Tooltip from '@mui/material/Tooltip'
import Typography from '@mui/material/Typography'

/**
 * In-CMS responsive story preview. Embeds the real website preview URL
 * (tokenized, renders the production ArticleView) in an iframe with a
 * device-width switcher — the site is fully responsive by viewport, so the
 * iframe width faithfully simulates desktop / tablet / mobile.
 */
const DEVICES = [
  { id: 'desktop', label: 'Desktop', icon: 'tabler-device-desktop', width: null },
  { id: 'tablet', label: 'Tablet (768px)', icon: 'tabler-device-ipad', width: 768 },
  { id: 'mobile', label: 'Mobile (375px)', icon: 'tabler-device-mobile', width: 375 }
]

const PreviewDialog = ({ open, onClose, url }) => {
  const [deviceId, setDeviceId] = useState('desktop')

  const device = DEVICES.find(entry => entry.id === deviceId) || DEVICES[0]

  return (
    <Dialog fullScreen open={open} onClose={onClose} aria-label='Story preview'>
      <AppBar position='relative' color='default' elevation={0} className='border-be'>
        <Toolbar variant='dense' className='gap-4'>
          <Typography variant='h6' className='flex-none'>
            Preview
          </Typography>
          <Typography variant='caption' color='text.secondary' className='flex-none'>
            Rendered by the live website — link expires in 30 minutes
          </Typography>
          <div className='flex-1' />
          <ToggleButtonGroup
            exclusive
            size='small'
            value={deviceId}
            onChange={(_event, next) => {
              if (next) setDeviceId(next)
            }}
            aria-label='Preview device width'
          >
            {DEVICES.map(entry => (
              <ToggleButton key={entry.id} value={entry.id} aria-label={entry.label}>
                <Tooltip title={entry.label}>
                  <i className={`${entry.icon} text-xl`} />
                </Tooltip>
              </ToggleButton>
            ))}
          </ToggleButtonGroup>
          <Button
            size='small'
            variant='tonal'
            startIcon={<i className='tabler-external-link' />}
            onClick={() => window.open(url, '_blank', 'noopener')}
            disabled={!url}
          >
            Open in new tab
          </Button>
          <Tooltip title='Close preview'>
            <IconButton onClick={onClose} aria-label='Close preview'>
              <i className='tabler-x' />
            </IconButton>
          </Tooltip>
        </Toolbar>
      </AppBar>
      <div className='flex justify-center is-full bs-full overflow-auto' style={{ background: 'var(--mui-palette-action-hover)' }}>
        {url ? (
          <iframe
            src={url}
            title='Story preview'
            style={{
              inlineSize: device.width ? `${device.width}px` : '100%',
              maxInlineSize: '100%',
              blockSize: '100%',
              border: 0,
              background: '#fff',
              boxShadow: device.width ? 'var(--mui-customShadows-lg)' : 'none'
            }}
          />
        ) : null}
      </div>
    </Dialog>
  )
}

export default PreviewDialog
