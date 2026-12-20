import { expect, it } from 'vitest'
import { createRenderer, createVNode } from './index'
import { PatchFlags } from '@vue/shared'

it('updates a declared camelCase prop from an optimized kebab-case prop', () => {
  const renderer = createRenderer<any, any>({
    createComment: (text: string) => ({ text }),
    insert: () => {},
    remove: () => {},
    createElement: () => ({}),
    createText: (text: string) => ({ text }),
    setText: () => {},
    setElementText: () => {},
    parentNode: () => null,
    nextSibling: () => null,
    patchProp: () => {},
  })
  let received: any
  const component = {
    props: ['fooBar'],
    setup(props: any) {
      received = props
      return () => null
    },
  }
  const root = {}
  renderer.render(
    createVNode(component, { 'foo-bar': 'before' }, null, PatchFlags.PROPS, [
      'foo-bar',
    ]),
    root,
  )
  expect(received.fooBar).toBe('before')

  renderer.render(
    createVNode(component, { 'foo-bar': 'after' }, null, PatchFlags.PROPS, [
      'foo-bar',
    ]),
    root,
  )
  expect(received.fooBar).toBe('after')
  expect(Object.keys(received)).toEqual(['fooBar'])
})

it('preserves an empty string when String precedes Boolean in prop types', () => {
  const renderer = createRenderer<any, any>({
    createComment: (text: string) => ({ text }),
    insert: () => {},
    remove: () => {},
    createElement: () => ({}),
    createText: (text: string) => ({ text }),
    setText: () => {},
    setElementText: () => {},
    parentNode: () => null,
    nextSibling: () => null,
    patchProp: () => {},
  })
  let received: any
  const component = {
    props: { checked: [String, Boolean] },
    setup(props: any) {
      received = props
      return () => null
    },
  }

  renderer.render(createVNode(component, { checked: '' }), {})
  expect(received.checked).toBe('')
})
