import { expect, it } from 'vitest'
import { reactive } from '@vue/reactivity'
import { createElementBlock, createVNode, openBlock } from './vnode'

it('tracks the clone when a component vnode created in a block is reused', () => {
  openBlock()
  const original = createVNode({ render: () => null })
  const clone = createVNode(original)
  const block = createElementBlock('div', null, [clone])

  expect(clone).not.toBe(original)
  expect(block.dynamicChildren).toEqual([clone])
  expect(block.dynamicChildren![0]).toBe(clone)
})

it('preserves the component implementation from a reactive object', () => {
  const component = { render: () => 'rendered' }
  const state = reactive({ component })

  const vnode = createVNode(state.component)

  expect(vnode.type).toBe(component)
  expect('Vue received a Component that was made a reactive object').toHaveBeenWarned()
})
