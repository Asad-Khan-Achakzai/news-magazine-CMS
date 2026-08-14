'use client'

// MUI Imports
import Card from '@mui/material/Card'
import CardContent from '@mui/material/CardContent'
import Divider from '@mui/material/Divider'
import ListItemIcon from '@mui/material/ListItemIcon'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'

// Third-party Imports
import { Placeholder } from '@tiptap/extension-placeholder'
import { TextAlign } from '@tiptap/extension-text-align'
import { Underline } from '@tiptap/extension-underline'
import { Link } from '@tiptap/extension-link'
import { EditorContent, useEditor, useEditorState } from '@tiptap/react'
import StarterKit from '@tiptap/starter-kit'
import classnames from 'classnames'
import { useEffect, useRef, useState } from 'react'

// Components Imports
import CustomIconButton from '@core/components/mui/IconButton'
import ExternalVideoDialog from '@components/editorial/ExternalVideoDialog'
import MediaPicker from '@components/editorial/MediaPicker'

// Lib Imports
import {
  FigureImageWithView,
  VideoEmbedWithView,
  VideoFileWithView
} from '@components/editorial/mediaNodeViews'
import { GalleryWithView, PullQuoteWithView } from '@components/editorial/blockNodeViews'
import { Callout } from '@/libs/tiptapCallout'

// Style Imports
import '@/libs/styles/tiptapEditor.css'

/** Localized media metadata for the story's language, falling back to English. */
const pickLocalized = (map, language) => map?.[language] || map?.en || ''

const ToolbarButton = ({ active, icon, onClick, label }) => (
  <CustomIconButton
    {...(active && { color: 'primary' })}
    variant='tonal'
    size='small'
    onClick={onClick}
    aria-label={label}
    title={label}
  >
    <i className={classnames(icon, { 'text-textSecondary': !active })} />
  </CustomIconButton>
)

const EditorToolbar = ({ editor, language = 'en' }) => {
  const [imagePickerOpen, setImagePickerOpen] = useState(false)
  const [videoPickerOpen, setVideoPickerOpen] = useState(false)
  const [externalVideoOpen, setExternalVideoOpen] = useState(false)
  const [insertMenuAnchor, setInsertMenuAnchor] = useState(null)

  // useEditorState's snapshot only refreshes on editor transactions, so right
  // after mount (editor created async via immediatelyRender: false) it can
  // still be null. Fall back to "nothing active" instead of hiding the toolbar.
  const state =
    useEditorState({
      editor,
      selector: ctx => {
        if (!ctx.editor) return null

        return {
          isBold: ctx.editor.isActive('bold'),
          isItalic: ctx.editor.isActive('italic'),
          isUnderline: ctx.editor.isActive('underline'),
          isStrike: ctx.editor.isActive('strike'),
          isH2: ctx.editor.isActive('heading', { level: 2 }),
          isH3: ctx.editor.isActive('heading', { level: 3 }),
          isBullet: ctx.editor.isActive('bulletList'),
          isOrdered: ctx.editor.isActive('orderedList'),
          isQuote: ctx.editor.isActive('blockquote'),
          isLink: ctx.editor.isActive('link')
        }
      }
    }) || {}

  if (!editor) return null

  const setLink = () => {
    const previous = editor.getAttributes('link').href
    const url = window.prompt('Link URL', previous || 'https://')

    if (url === null) return

    if (url === '') {
      editor.chain().focus().extendMarkRange('link').unsetLink().run()

      return
    }

    editor.chain().focus().extendMarkRange('link').setLink({ href: url }).run()
  }

  const insertImage = media => {
    editor
      .chain()
      .focus()
      .setFigureImage({
        src: media.url,
        alt: pickLocalized(media.alt, language),
        width: media.width || null,
        height: media.height || null,
        caption: pickLocalized(media.caption, language)
      })
      .run()
  }

  const insertUploadedVideo = media => {
    const portrait = media.height > 0 && media.width > 0 && media.height > media.width
    const attrs = { src: media.url, 'data-orientation': portrait ? 'portrait' : 'landscape' }

    if (media.width > 0 && media.height > 0) attrs.style = `aspect-ratio: ${media.width} / ${media.height}`

    editor.chain().focus().setVideoFile(attrs).run()
  }

  // The dialog already resolved the embed (server-side dimensions included).
  const insertExternalVideo = info => {
    const attrs = { src: info.embedUrl, title: 'Embedded video', 'data-orientation': info.orientation }

    if (info.width && info.height) attrs.style = `aspect-ratio: ${info.width} / ${info.height}`

    editor.chain().focus().setVideoEmbed(attrs).run()
  }

  return (
    <div className='flex flex-wrap gap-x-3 gap-y-1 pbs-4 pbe-3 pli-4'>
      <ToolbarButton active={state.isBold} icon='tabler-bold' label='Bold' onClick={() => editor.chain().focus().toggleBold().run()} />
      <ToolbarButton active={state.isItalic} icon='tabler-italic' label='Italic' onClick={() => editor.chain().focus().toggleItalic().run()} />
      <ToolbarButton active={state.isUnderline} icon='tabler-underline' label='Underline' onClick={() => editor.chain().focus().toggleUnderline().run()} />
      <ToolbarButton active={state.isStrike} icon='tabler-strikethrough' label='Strikethrough' onClick={() => editor.chain().focus().toggleStrike().run()} />
      <ToolbarButton active={state.isH2} icon='tabler-h-2' label='Heading 2' onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
      <ToolbarButton active={state.isH3} icon='tabler-h-3' label='Heading 3' onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
      <ToolbarButton active={state.isBullet} icon='tabler-list' label='Bullet list' onClick={() => editor.chain().focus().toggleBulletList().run()} />
      <ToolbarButton active={state.isOrdered} icon='tabler-list-numbers' label='Numbered list' onClick={() => editor.chain().focus().toggleOrderedList().run()} />
      <ToolbarButton active={state.isQuote} icon='tabler-quote' label='Blockquote' onClick={() => editor.chain().focus().toggleBlockquote().run()} />
      <ToolbarButton active={state.isLink} icon='tabler-link' label='Link' onClick={setLink} />
      <ToolbarButton
        active={false}
        icon='tabler-plus'
        label='Insert content block'
        onClick={event => setInsertMenuAnchor(event.currentTarget)}
      />

      <Menu anchorEl={insertMenuAnchor} open={Boolean(insertMenuAnchor)} onClose={() => setInsertMenuAnchor(null)}>
        <MenuItem
          onClick={() => {
            setInsertMenuAnchor(null)
            setImagePickerOpen(true)
          }}
        >
          <ListItemIcon>
            <i className='tabler-photo text-xl' />
          </ListItemIcon>
          Image
        </MenuItem>
        <MenuItem
          onClick={() => {
            setInsertMenuAnchor(null)
            setVideoPickerOpen(true)
          }}
        >
          <ListItemIcon>
            <i className='tabler-movie text-xl' />
          </ListItemIcon>
          Video from media library
        </MenuItem>
        <MenuItem
          onClick={() => {
            setInsertMenuAnchor(null)
            setExternalVideoOpen(true)
          }}
        >
          <ListItemIcon>
            <i className='tabler-brand-youtube text-xl' />
          </ListItemIcon>
          External video (YouTube, Vimeo, Facebook)
        </MenuItem>
        <MenuItem
          onClick={() => {
            setInsertMenuAnchor(null)
            editor.chain().focus().setGallery().run()
          }}
        >
          <ListItemIcon>
            <i className='tabler-library-photo text-xl' />
          </ListItemIcon>
          Image gallery
        </MenuItem>
        <MenuItem
          onClick={() => {
            setInsertMenuAnchor(null)
            editor.chain().focus().setPullQuote().run()
          }}
        >
          <ListItemIcon>
            <i className='tabler-blockquote text-xl' />
          </ListItemIcon>
          Pull quote
        </MenuItem>
        <MenuItem
          onClick={() => {
            setInsertMenuAnchor(null)
            editor.chain().focus().toggleCallout().run()
          }}
        >
          <ListItemIcon>
            <i className='tabler-info-square-rounded text-xl' />
          </ListItemIcon>
          Callout box
        </MenuItem>
        <MenuItem
          onClick={() => {
            setInsertMenuAnchor(null)
            editor.chain().focus().setHorizontalRule().run()
          }}
        >
          <ListItemIcon>
            <i className='tabler-separator-horizontal text-xl' />
          </ListItemIcon>
          Section divider
        </MenuItem>
      </Menu>

      <MediaPicker open={imagePickerOpen} onClose={() => setImagePickerOpen(false)} onSelect={insertImage} />
      <MediaPicker
        open={videoPickerOpen}
        kind='video'
        onClose={() => setVideoPickerOpen(false)}
        onSelect={insertUploadedVideo}
      />
      <ExternalVideoDialog
        open={externalVideoOpen}
        onClose={() => setExternalVideoOpen(false)}
        onInsert={insertExternalVideo}
      />
    </div>
  )
}

/**
 * Newsroom rich text editor.
 * - `direction` flips typing direction for Urdu/Pashto.
 * - `language` selects localized media metadata (alt/caption) on insertion.
 * - onChange delivers { html, json } debounce-free; the parent owns autosave timing.
 */
const RichTextEditor = ({ value, onChange, placeholder = 'Write the story…', direction = 'ltr', language = 'en' }) => {
  const isInternalUpdate = useRef(false)

  const editor = useEditor({
    extensions: [
      StarterKit.configure({ underline: false, link: false }),
      Underline,
      Link.configure({ openOnClick: false, autolink: true }),
      Placeholder.configure({ placeholder }),
      TextAlign.configure({ types: ['heading', 'paragraph'] }),
      FigureImageWithView,
      VideoEmbedWithView,
      VideoFileWithView,
      PullQuoteWithView,
      GalleryWithView,
      Callout
    ],
    immediatelyRender: false,
    content: value || '',
    editorProps: {
      attributes: {
        dir: direction,
        class: 'article-editor-content'
      }
    },
    onUpdate: ({ editor: instance }) => {
      isInternalUpdate.current = true
      onChange?.({ html: instance.getHTML(), json: instance.getJSON() })
    }
  })

  // External value replacement (e.g. after loading or switching tabs).
  useEffect(() => {
    if (!editor) return

    if (isInternalUpdate.current) {
      isInternalUpdate.current = false

      return
    }

    if (value !== undefined && value !== editor.getHTML()) {
      editor.commands.setContent(value || '', { emitUpdate: false })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, editor])

  useEffect(() => {
    if (!editor) return
    editor.setOptions({ editorProps: { attributes: { dir: direction, class: 'article-editor-content' } } })
  }, [direction, editor])

  // Node views receive no props from here — stash the story language on the
  // editor so e.g. the gallery view can prefill localized alt/caption text.
  useEffect(() => {
    if (editor) editor.storage.editorialLanguage = language
  }, [language, editor])

  return (
    <Card className='p-0 border shadow-none'>
      <CardContent className='p-0'>
        <EditorToolbar editor={editor} language={language} />
        <Divider className='mli-4' />
        <EditorContent editor={editor} className='min-bs-[320px] max-bs-[640px] overflow-y-auto flex' dir={direction} />
      </CardContent>
    </Card>
  )
}

export default RichTextEditor
