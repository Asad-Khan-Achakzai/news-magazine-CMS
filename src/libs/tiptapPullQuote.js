import { Node } from '@tiptap/core'

/**
 * Editorial pull quote: renders `blockquote[data-variant=pull] > p + cite?`,
 * a shape the backend sanitizer allows and the website styles as a large
 * breakout quote. Distinct from the regular blockquote (StarterKit), which
 * stays available for quoting sources inline.
 */
export const PullQuote = Node.create({
  name: 'pullQuote',
  group: 'block',
  content: 'inline*',
  defining: true,
  draggable: true,

  addAttributes() {
    return {
      cite: { default: '' }
    }
  },

  parseHTML() {
    return [
      {
        tag: "blockquote[data-variant='pull']",
        // Outrank StarterKit's generic blockquote rule (default priority 50).
        priority: 60,
        contentElement: element => {
          const p = element.querySelector('p')

          if (p) return p

          // Text directly inside the blockquote — parse a copy without the
          // citation so it doesn't leak into the quote text.
          const clone = element.cloneNode(true)

          clone.querySelectorAll('cite').forEach(cite => cite.remove())

          return clone
        },
        getAttrs: element => ({ cite: element.querySelector('cite')?.textContent || '' })
      }
    ]
  },

  renderHTML({ node }) {
    const children = [['p', 0]]

    if (node.attrs.cite) children.push(['cite', node.attrs.cite])

    return ['blockquote', { 'data-variant': 'pull' }, ...children]
  },

  addCommands() {
    return {
      setPullQuote:
        (attrs = {}) =>
        ({ commands }) =>
          commands.insertContent({ type: this.name, attrs })
    }
  }
})
