import { Node } from '@tiptap/core'

/**
 * Editorial callout / highlight box: renders `aside[data-block=callout]`
 * containing regular paragraphs. Used for key facts, warnings and editor
 * notes; the website styles it as a tinted box with a navy accent border.
 */
export const Callout = Node.create({
  name: 'callout',
  group: 'block',
  content: 'paragraph+',
  defining: true,

  parseHTML() {
    return [{ tag: "aside[data-block='callout']" }, { tag: 'aside' }]
  },

  renderHTML() {
    return ['aside', { 'data-block': 'callout' }, 0]
  },

  addCommands() {
    return {
      toggleCallout:
        () =>
        ({ commands }) =>
          commands.toggleWrap(this.name)
    }
  }
})
