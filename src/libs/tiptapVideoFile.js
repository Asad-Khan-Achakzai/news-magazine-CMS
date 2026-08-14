import { Node } from '@tiptap/core'

/**
 * Atom block node for an uploaded (R2-hosted) video in the story body:
 * renders a plain `<video controls>` element. The backend sanitizer only
 * keeps `<video>` tags whose src/poster point at our media host, so this is
 * strictly for Media Library assets — external platforms use VideoEmbed.
 */
export const VideoFile = Node.create({
  name: 'videoFile',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      poster: { default: null },
      'data-orientation': { default: 'landscape' },

      // Semantic layout intent (standard/wide/full); the website design
      // system decides what each value means per breakpoint.
      'data-layout': {
        default: 'standard',
        parseHTML: element => element.getAttribute('data-layout') || 'standard',
        renderHTML: attrs =>
          attrs['data-layout'] && attrs['data-layout'] !== 'standard' ? { 'data-layout': attrs['data-layout'] } : {}
      },

      // Real aspect ratio from the media record, e.g. "aspect-ratio: 1920 / 1080".
      style: {
        default: null,
        parseHTML: element => element.getAttribute('style'),
        renderHTML: attrs => (attrs.style ? { style: attrs.style } : {})
      }
    }
  },

  parseHTML() {
    return [{ tag: 'video[src]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'video',
      {
        ...HTMLAttributes,
        controls: 'true',
        preload: 'metadata',
        playsinline: 'true'
      }
    ]
  },

  addCommands() {
    return {
      setVideoFile:
        attrs =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs })
    }
  }
})
