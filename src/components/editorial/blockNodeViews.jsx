'use client'

// React Imports
import { useState } from 'react'

// MUI Imports
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import InputBase from '@mui/material/InputBase'
import ToggleButton from '@mui/material/ToggleButton'
import ToggleButtonGroup from '@mui/material/ToggleButtonGroup'
import Tooltip from '@mui/material/Tooltip'

// Third-party Imports
import { NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer } from '@tiptap/react'
import classnames from 'classnames'

// Component Imports
import MediaPicker from '@components/editorial/MediaPicker'

// Lib Imports
import { Gallery } from '@/libs/tiptapGallery'
import { PullQuote } from '@/libs/tiptapPullQuote'

/** Localized media metadata for the story's language, falling back to English. */
const pickLocalized = (map, language) => map?.[language] || map?.en || ''

/** Story language stashed on the editor by RichTextEditor (node views have no props). */
const editorLanguage = editor => editor?.storage?.editorialLanguage || 'en'

const PullQuoteView = ({ node, selected, updateAttributes, deleteNode }) => (
  <NodeViewWrapper
    as='blockquote'
    data-variant='pull'
    className={classnames('pullquote-nodeview', { 'is-selected': selected })}
  >
    <NodeViewContent as='p' data-placeholder='Pull quote…' />
    <div className='pullquote-nodeview__controls' contentEditable={false}>
      <InputBase
        className='pullquote-nodeview__cite'
        placeholder='Attribution (optional) — e.g. Dr. Ayesha Khan'
        value={node.attrs.cite || ''}
        onChange={e => updateAttributes({ cite: e.target.value })}
      />
      <Tooltip title='Remove pull quote'>
        <IconButton size='small' color='error' onClick={deleteNode} aria-label='Remove pull quote'>
          <i className='tabler-trash text-lg' />
        </IconButton>
      </Tooltip>
    </div>
  </NodeViewWrapper>
)

const GalleryView = ({ node, editor, selected, updateAttributes, deleteNode }) => {
  const [pickerOpen, setPickerOpen] = useState(false)
  const { images, layout } = node.attrs

  const addImage = media => {
    if (node.attrs.images.some(image => image.src === media.url)) return

    const language = editorLanguage(editor)

    updateAttributes({
      images: [
        ...node.attrs.images,
        {
          src: media.url,
          alt: pickLocalized(media.alt, language),
          width: media.width || null,
          height: media.height || null,
          caption: pickLocalized(media.caption, language)
        }
      ]
    })
  }

  const removeImage = index => {
    updateAttributes({ images: images.filter((_img, i) => i !== index) })
  }

  const deselectImage = media => {
    updateAttributes({ images: node.attrs.images.filter(image => image.src !== media.url) })
  }

  return (
    <NodeViewWrapper className={classnames('gallery-nodeview', { 'is-selected': selected })}>
      {images.length ? (
        <div className='gallery-nodeview__grid' contentEditable={false}>
          {images.map((image, index) => (
            <div key={`${image.src}-${index}`} className='gallery-nodeview__item'>
              <img src={image.src} alt={image.alt || ''} />
              <Tooltip title='Remove from gallery'>
                <IconButton
                  size='small'
                  className='gallery-nodeview__remove'
                  onClick={() => removeImage(index)}
                  aria-label='Remove from gallery'
                >
                  <i className='tabler-x text-base' />
                </IconButton>
              </Tooltip>
            </div>
          ))}
        </div>
      ) : (
        <div className='gallery-nodeview__empty' contentEditable={false}>
          <i className='tabler-library-photo text-2xl' />
          Empty gallery — add images from the media library
        </div>
      )}
      <div className='gallery-nodeview__controls' contentEditable={false}>
        <span className='gallery-nodeview__drag' data-drag-handle role='button' aria-label='Drag to reorder' title='Drag to reorder'>
          <i className='tabler-grip-vertical text-lg' />
        </span>
        <ToggleButtonGroup
          exclusive
          size='small'
          value={layout}
          onChange={(_e, next) => {
            if (next) updateAttributes({ layout: next })
          }}
          aria-label='Gallery layout'
        >
          <ToggleButton value='grid' aria-label='Grid'>
            <Tooltip title='Grid'>
              <i className='tabler-layout-grid text-lg' />
            </Tooltip>
          </ToggleButton>
          <ToggleButton value='carousel' aria-label='Carousel'>
            <Tooltip title='Carousel'>
              <i className='tabler-carousel-horizontal text-lg' />
            </Tooltip>
          </ToggleButton>
        </ToggleButtonGroup>
        <Button size='small' variant='tonal' startIcon={<i className='tabler-photo-plus' />} onClick={() => setPickerOpen(true)}>
          Add images
        </Button>
        <Tooltip title='Remove gallery'>
          <IconButton size='small' color='error' onClick={deleteNode} aria-label='Remove gallery'>
            <i className='tabler-trash text-lg' />
          </IconButton>
        </Tooltip>
      </div>
      <MediaPicker
        keepOpen
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        onSelect={addImage}
        onDeselect={deselectImage}
        selectedUrls={images.map(image => image.src)}
      />
    </NodeViewWrapper>
  )
}

export const PullQuoteWithView = PullQuote.extend({
  addNodeView() {
    return ReactNodeViewRenderer(PullQuoteView)
  }
})

export const GalleryWithView = Gallery.extend({
  addNodeView() {
    return ReactNodeViewRenderer(GalleryView)
  }
})
