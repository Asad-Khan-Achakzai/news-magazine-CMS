import { Node } from '@tiptap/core'

/**
 * Image gallery: an atom block storing an ordered list of Media Library
 * images, emitted as `div[data-block=gallery][data-layout] > figure > img`
 * (+ optional figcaption). Layouts are semantic — `grid` or `carousel` — and
 * the website renders both with CSS only (grid / scroll-snap), so no client
 * JS ships with the article.
 */
export const GALLERY_LAYOUTS = ['grid', 'carousel']

export const Gallery = Node.create({
  name: 'gallery',
  group: 'block',
  atom: true,
  draggable: true,

  addAttributes() {
    return {
      layout: { default: 'grid' },

      // [{ src, alt, width, height, caption }]
      images: { default: [] }
    }
  },

  parseHTML() {
    return [
      {
        tag: "div[data-block='gallery']",
        getAttrs: element => {
          const images = Array.from(element.querySelectorAll('figure'))
            .map(figure => {
              const img = figure.querySelector('img')

              if (!img || !img.getAttribute('src')) return null

              return {
                src: img.getAttribute('src'),
                alt: img.getAttribute('alt') || '',
                width: img.getAttribute('width') || null,
                height: img.getAttribute('height') || null,
                caption: figure.querySelector('figcaption')?.textContent || ''
              }
            })
            .filter(Boolean)

          if (!images.length) return false

          const layout = element.getAttribute('data-layout')

          return { layout: GALLERY_LAYOUTS.includes(layout) ? layout : 'grid', images }
        }
      }
    ]
  },

  renderHTML({ node }) {
    const figures = node.attrs.images.map(image => {
      const imgAttrs = { src: image.src, alt: image.alt || '', loading: 'lazy' }

      if (image.width) imgAttrs.width = image.width
      if (image.height) imgAttrs.height = image.height

      const children = [['img', imgAttrs]]

      if (image.caption) children.push(['figcaption', image.caption])

      return ['figure', ...children]
    })

    return ['div', { 'data-block': 'gallery', 'data-layout': node.attrs.layout }, ...figures]
  },

  addCommands() {
    return {
      setGallery:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs })
    }
  }
})
