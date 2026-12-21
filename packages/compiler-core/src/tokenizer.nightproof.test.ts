import { expect, it } from 'vitest'
import { NodeTypes } from './ast'
import { baseParse } from './parser'

it('separates attribute names at a carriage return', () => {
  const root = baseParse('<div first\rsecond></div>')
  const element = root.children[0]
  expect(element.type).toBe(NodeTypes.ELEMENT)
  if (element.type !== NodeTypes.ELEMENT) throw new Error('Expected an element')
  expect(element.props.map(prop => prop.name)).toEqual(['first', 'second'])
})

it('preserves elements following a short empty comment', () => {
  const root = baseParse('<!--><p>hello</p>')
  expect(root.children).toMatchObject([
    { type: NodeTypes.COMMENT, content: '' },
    { type: NodeTypes.ELEMENT, tag: 'p', children: [{ content: 'hello' }] },
  ])
})

it('closes a script after a literal less-than sign in HTML mode', () => {
  const root = baseParse('<script><</script><p></p>', { parseMode: 'html' })
  expect(root.children).toMatchObject([
    { tag: 'script', children: [{ type: NodeTypes.TEXT, content: '<' }] },
    { tag: 'p' },
  ])
})
