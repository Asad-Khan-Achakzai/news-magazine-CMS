import { Node } from '@tiptap/core'

/**
 * Block image with an editable caption: renders `figure > img + figcaption`,
 * the exact shape the backend sanitizer already allows and the public site
 * already styles. `src` always points at our R2-hosted media; the caption is
 * plain editable text (prefilled from the media record's localized caption).
 *
 * Editorial extras:
 * - `data-layout` stores semantic layout intent (standard/wide/full/start/end);
 *   the website design system decides what each value means per breakpoint.
 * - `credit` renders as `<span data-credit>` after the figcaption, prefilled
 *   from the media record's credit.
 */
export const IMAGE_LAYOUTS = ['standard', 'wide', 'full', 'start', 'end']

export const FigureImage = Node.create({
  name: 'figureImage',
  group: 'block',
  content: 'inline*',
  draggable: true,
  isolating: true,

  addAttributes() {
    return {
      src: { default: null },
      alt: { default: '' },
      width: { default: null },
      height: { default: null },
      layout: { default: 'standard' },
      credit: { default: '' }
    }
  },

  parseHTML() {
    return [
      {
        tag: 'figure',
        // The sanitizer drops empty <figcaption> tags, so saved captionless
        // figures have none — fall back to an empty element instead of null.
        contentElement: element =>
          element.querySelector('figcaption') || element.ownerDocument.createElement('figcaption'),
        getAttrs: element => {
          const img = element.querySelector('img')

          if (!img || !img.getAttribute('src')) return false

          const layout = element.getAttribute('data-layout')

          return {
            src: img.getAttribute('src'),
            alt: img.getAttribute('alt') || '',
            width: img.getAttribute('width'),
            height: img.getAttribute('height'),
            layout: IMAGE_LAYOUTS.includes(layout) ? layout : 'standard',
            credit: element.querySelector('[data-credit]')?.textContent || ''
          }
        }
      },
      // A bare pasted <img> becomes a captionless figure.
      {
        tag: 'img[src]',
        getAttrs: element => ({
          src: element.getAttribute('src'),
          alt: element.getAttribute('alt') || '',
          width: element.getAttribute('width'),
          height: element.getAttribute('height')
        })
      }
    ]
  },

  renderHTML({ node }) {
    const { src, alt, width, height, layout, credit } = node.attrs

    const figureAttrs = {}

    if (layout && layout !== 'standard') figureAttrs['data-layout'] = layout

    const imgAttrs = { src, alt: alt || '', loading: 'lazy' }

    if (width) imgAttrs.width = width
    if (height) imgAttrs.height = height

    const children = [['img', imgAttrs], ['figcaption', 0]]

    if (credit) children.push(['span', { 'data-credit': '' }, credit])

    return ['figure', figureAttrs, ...children]
  },

  addCommands() {
    return {
      setFigureImage:
        ({ caption, ...attrs }) =>
        ({ chain }) =>
          chain()
            .insertContent({
              type: this.name,
              attrs,
              content: caption ? [{ type: 'text', text: caption }] : []
            })
            .run()
    }
  }
})
