import { Node } from '@tiptap/core'

/**
 * Atom block node holding a platform video iframe (YouTube / Vimeo /
 * Facebook). `src` is always a canonical embed URL produced by
 * `parseVideoUrl`; the backend sanitizer enforces the hostname allowlist
 * again at save time.
 */
export const VideoEmbed = Node.create({
  name: 'videoEmbed',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      src: { default: null },
      title: { default: 'Embedded video' },
      'data-orientation': { default: 'landscape' },

      // Semantic layout intent (standard/wide/full); the website design
      // system decides what each value means per breakpoint.
      'data-layout': {
        default: 'standard',
        parseHTML: element => element.getAttribute('data-layout') || 'standard',
        renderHTML: attrs =>
          attrs['data-layout'] && attrs['data-layout'] !== 'standard' ? { 'data-layout': attrs['data-layout'] } : {}
      },

      // Real aspect ratio when the backend resolved it, e.g. "aspect-ratio: 960 / 720".
      style: {
        default: null,
        parseHTML: element => element.getAttribute('style'),
        renderHTML: attrs => (attrs.style ? { style: attrs.style } : {})
      }
    }
  },

  parseHTML() {
    return [{ tag: 'iframe[src]' }]
  },

  renderHTML({ HTMLAttributes }) {
    return [
      'iframe',
      {
        ...HTMLAttributes,
        width: '560',
        height: '315',
        allow: 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture',
        allowfullscreen: 'true'
      }
    ]
  },

  addCommands() {
    return {
      setVideoEmbed:
        attrs =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs })
    }
  }
})
