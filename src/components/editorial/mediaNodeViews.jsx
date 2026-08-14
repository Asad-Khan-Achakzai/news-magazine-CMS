'use client'

// MUI Imports
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Tooltip from '@mui/material/Tooltip'

// Third-party Imports
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import classnames from 'classnames'

// Lib Imports
import { FigureImage } from '@/libs/tiptapFigureImage'
import { VideoEmbed } from '@/libs/tiptapVideoEmbed'
import { VideoFile } from '@/libs/tiptapVideoFile'

/**
 * React node views for the editorial media nodes. Each block shows a compact
 * control bar (visible on hover/selection) where the editor picks a semantic
 * layout preset — the website design system decides what each preset means
 * per breakpoint, so there are no pixel inputs anywhere.
 */

const LAYOUT_META = {
  standard: { icon: 'tabler-layout-align-center', label: 'Standard (column width)' },
  wide: { icon: 'tabler-viewport-wide', label: 'Wide' },
  full: { icon: 'tabler-arrows-horizontal', label: 'Full width' },
  // Logical values: "start" floats left in English, right in Urdu/Pashto.
  start: { icon: 'tabler-float-left', iconRtl: 'tabler-float-right', label: 'Float to start, text wraps' },
  end: { icon: 'tabler-float-right', iconRtl: 'tabler-float-left', label: 'Float to end, text wraps' }
}

const LayoutControl = ({ value, options, disabledOptions = [], rtl = false, onChange }) => (
  <ToggleButtonGroup
    exclusive
    size='small'
    value={value || 'standard'}
    onChange={(_e, next) => {
      if (next) onChange(next)
    }}
    aria-label='Layout'
  >
    {options.map(option => {
      const meta = LAYOUT_META[option]
      const icon = rtl && meta.iconRtl ? meta.iconRtl : meta.icon

      return (
        <ToggleButton
          key={option}
          value={option}
          disabled={disabledOptions.includes(option)}
          aria-label={meta.label}
        >
          <Tooltip title={meta.label}>
            <i className={classnames(icon, 'text-lg')} />
          </Tooltip>
        </ToggleButton>
      )
    })}
  </ToggleButtonGroup>
)

const ControlBar = ({ children }) => (
  <div className='media-nodeview__controls' contentEditable={false}>
    <span className='media-nodeview__drag' data-drag-handle role='button' aria-label='Drag to reorder' title='Drag to reorder'>
      <i className='tabler-grip-vertical text-lg' />
    </span>
    {children}
  </div>
)

const isRtl = editor => editor?.view?.dom?.getAttribute('dir') === 'rtl'

/** "aspect-ratio: 960 / 720" (stored attr string) → React style object. */
const ratioStyle = styleAttr => {
  const match = /aspect-ratio:\s*([^;]+)/.exec(styleAttr || '')

  return match ? { aspectRatio: match[1].trim() } : undefined
}

const FigureImageView = ({ node, editor, selected, updateAttributes, deleteNode }) => {
  const { src, alt, layout, credit } = node.attrs

  return (
    <NodeViewWrapper
      as='figure'
      data-layout={layout && layout !== 'standard' ? layout : undefined}
      className={classnames('media-nodeview media-nodeview--figure', { 'is-selected': selected })}
    >
      <img src={src} alt={alt || ''} contentEditable={false} />
      <NodeViewContent as='figcaption' data-placeholder='Write a caption…' />
      {credit ? (
        <span className='media-nodeview__credit' contentEditable={false}>
          {credit}
        </span>
      ) : null}
      <ControlBar>
        <LayoutControl
          value={layout}
          options={['standard', 'wide', 'full', 'start', 'end']}
          rtl={isRtl(editor)}
          onChange={next => updateAttributes({ layout: next })}
        />
        <InputBase
          className='media-nodeview__input'
          placeholder='Credit — e.g. Reuters'
          value={credit || ''}
          onChange={e => updateAttributes({ credit: e.target.value })}
        />
        <InputBase
          className={classnames('media-nodeview__input', { 'media-nodeview__input--missing': !alt })}
          placeholder='Alt text (required for accessibility)'
          value={alt || ''}
          onChange={e => updateAttributes({ alt: e.target.value })}
        />
        <Tooltip title='Remove image'>
          <IconButton size='small' color='error' onClick={deleteNode} aria-label='Remove image'>
            <i className='tabler-trash text-lg' />
          </IconButton>
        </Tooltip>
      </ControlBar>
    </NodeViewWrapper>
  )
}

const VideoEmbedView = ({ node, editor, selected, updateAttributes, deleteNode }) => {
  const layout = node.attrs['data-layout']
  const portrait = node.attrs['data-orientation'] === 'portrait'

  return (
    <NodeViewWrapper
      data-layout={layout && layout !== 'standard' ? layout : undefined}
      className={classnames('media-nodeview media-nodeview--video', { 'is-selected': selected })}
    >
      <iframe
        src={node.attrs.src}
        title={node.attrs.title || 'Embedded video'}
        data-orientation={node.attrs['data-orientation']}
        style={ratioStyle(node.attrs.style)}
        allow='accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture'
        allowFullScreen
      />
      <ControlBar>
        <LayoutControl
          value={layout}
          options={['standard', 'wide', 'full']}
          // A 9:16 Reel can never render wide — the site CSS enforces it, the
          // editor just doesn't offer it.
          disabledOptions={portrait ? ['wide', 'full'] : []}
          rtl={isRtl(editor)}
          onChange={next => updateAttributes({ 'data-layout': next })}
        />
        <Tooltip title='Remove video'>
          <IconButton size='small' color='error' onClick={deleteNode} aria-label='Remove video'>
            <i className='tabler-trash text-lg' />
          </IconButton>
        </Tooltip>
      </ControlBar>
    </NodeViewWrapper>
  )
}

const VideoFileView = ({ node, editor, selected, updateAttributes, deleteNode }) => {
  const layout = node.attrs['data-layout']
  const portrait = node.attrs['data-orientation'] === 'portrait'

  return (
    <NodeViewWrapper
      data-layout={layout && layout !== 'standard' ? layout : undefined}
      className={classnames('media-nodeview media-nodeview--video', { 'is-selected': selected })}
    >
      <video
        src={node.attrs.src}
        poster={node.attrs.poster || undefined}
        data-orientation={node.attrs['data-orientation']}
        style={ratioStyle(node.attrs.style)}
        controls
        preload='metadata'
        playsInline
      />
      <ControlBar>
        <LayoutControl
          value={layout}
          options={['standard', 'wide', 'full']}
          disabledOptions={portrait ? ['wide', 'full'] : []}
          rtl={isRtl(editor)}
          onChange={next => updateAttributes({ 'data-layout': next })}
        />
        <Tooltip title='Remove video'>
          <IconButton size='small' color='error' onClick={deleteNode} aria-label='Remove video'>
            <i className='tabler-trash text-lg' />
          </IconButton>
        </Tooltip>
      </ControlBar>
    </NodeViewWrapper>
  )
}

/* Editor extensions = the shared schema nodes + React node views. The HTML
   output (getHTML) still comes from each node's renderHTML, so the saved
   shape stays byte-identical to the plain nodes. */

export const FigureImageWithView = FigureImage.extend({
  addNodeView() {
    return ReactNodeViewRenderer(FigureImageView)
  }
})

export const VideoEmbedWithView = VideoEmbed.extend({
  addNodeView() {
    return ReactNodeViewRenderer(VideoEmbedView)
  }
})

export const VideoFileWithView = VideoFile.extend({
  addNodeView() {
    return ReactNodeViewRenderer(VideoFileView)
  }
})
