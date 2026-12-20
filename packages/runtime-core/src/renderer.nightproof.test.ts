import { expect, test } from 'vitest'
import { Fragment, createRenderer, createVNode } from './index'

test('applies every nested slotted scope to rendered content', () => {
  type Node = { children: Node[]; scopes: string[]; parent?: Node }
  const node = (): Node => ({ children: [], scopes: [] })
  const renderer = createRenderer<Node, Node>({
    createElement: node,
    createText: node,
    createComment: node,
    setText: () => {},
    setElementText: () => {},
    patchProp: () => {},
    insert(child, parent, anchor) {
      child.parent = parent
      const index = anchor ? parent.children.indexOf(anchor) : -1
      parent.children.splice(index < 0 ? parent.children.length : index, 0, child)
    },
    remove: () => {},
    parentNode: child => child.parent || null,
    nextSibling: () => null,
    setScopeId: (el, id) => el.scopes.push(id),
  })

  const content = createVNode('div')
  const innerSlot = createVNode(Fragment, null, [content])
  innerSlot.slotScopeIds = ['data-v-inner-s']
  const outerSlot = createVNode(Fragment, null, [innerSlot])
  outerSlot.slotScopeIds = ['data-v-outer-s']
  renderer.render(outerSlot, node())

  expect((content.el as Node).scopes).toEqual([
    'data-v-outer-s',
    'data-v-inner-s',
  ])
})

test('applies nested slotted scopes to content added during an update', () => {
  type Node = { children: Node[]; scopes: string[]; parent?: Node }
  const node = (): Node => ({ children: [], scopes: [] })
  const renderer = createRenderer<Node, Node>({
    createElement: node,
    createText: node,
    createComment: node,
    setText: () => {},
    setElementText: () => {},
    patchProp: () => {},
    insert(child, parent, anchor) {
      child.parent = parent
      const index = anchor ? parent.children.indexOf(anchor) : -1
      parent.children.splice(index < 0 ? parent.children.length : index, 0, child)
    },
    remove: () => {},
    parentNode: child => child.parent || null,
    nextSibling: () => null,
    setScopeId: (el, id) => el.scopes.push(id),
  })

  const root = node()
  const outer = (children: ReturnType<typeof createVNode>[]) => {
    const slot = createVNode(Fragment, null, children)
    slot.slotScopeIds = ['data-v-outer-s']
    return slot
  }
  renderer.render(outer([]), root)

  const content = createVNode('div')
  const innerSlot = createVNode(Fragment, null, [content])
  innerSlot.slotScopeIds = ['data-v-inner-s']
  renderer.render(outer([innerSlot]), root)

  expect((content.el as Node).scopes).toEqual([
    'data-v-outer-s',
    'data-v-inner-s',
  ])
})
