import { expect, it } from 'vitest'
import { NodeTypes } from './ast'
import { baseParse } from './parser'

it('preserves the separator between static class names', () => {
  const root = baseParse('<div class="first second"></div>')
  expect(root.children[0]).toMatchObject({
    type: NodeTypes.ELEMENT,
    props: [
      {
        type: NodeTypes.ATTRIBUTE,
        name: 'class',
        value: { type: NodeTypes.TEXT, content: 'first second' },
      },
    ],
  })
})
