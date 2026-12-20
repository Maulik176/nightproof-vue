import { expect, it, vi } from 'vitest'
import type { ComponentInternalInstance } from './component'
import { renderComponentRoot } from './componentRenderUtils'
import type { TransitionHooks } from './components/BaseTransition'
import { Teleport } from './components/Teleport'
import { Comment, Fragment, createVNode } from './vnode'
import { PatchFlags } from '@vue/shared'

it('restores the parent scope id after a nested component render', () => {
  const child = () => createVNode('span')
  const childInstance = {
    type: child,
    vnode: createVNode(child),
    propsOptions: [null],
    props: {},
    attrs: {},
  } as unknown as ComponentInternalInstance
  const parent = Object.assign(
    () => {
      renderComponentRoot(childInstance)
      return createVNode('div')
    },
    { __scopeId: 'data-v-parent' },
  )
  const parentInstance = {
    type: parent,
    vnode: createVNode(parent),
    propsOptions: [null],
    props: {},
    attrs: {},
  } as unknown as ComponentInternalInstance

  expect(renderComponentRoot(parentInstance).scopeId).toBe('data-v-parent')
})

it('keeps the dynamic root in sync with inherited attributes beside a comment', () => {
  const child = createVNode('div', null, 'content', PatchFlags.TEXT)
  const root = createVNode(
    Fragment,
    null,
    [createVNode(Comment, null, 'comment'), child],
    PatchFlags.DEV_ROOT_FRAGMENT,
  )
  root.dynamicChildren = [child]
  const component = () => root
  const instance = {
    type: component,
    vnode: createVNode(component),
    propsOptions: [null],
    props: {},
    attrs: { class: 'inherited' },
  } as unknown as ComponentInternalInstance

  const result = renderComponentRoot(instance)
  const updatedChild = (result.children as typeof root.dynamicChildren)![1]
  expect(updatedChild.props?.class).toBe('inherited')
  expect(result.dynamicChildren![0]).toBe(updatedChild)
})

it('falls through model listeners without a corresponding declared prop', () => {
  const listener = vi.fn()
  const component = Object.assign(() => createVNode('div'), { props: {} })
  const instance = {
    type: component,
    vnode: createVNode(component),
    propsOptions: [{}],
    props: {},
    attrs: { 'onUpdate:missing': listener },
  } as unknown as ComponentInternalInstance

  expect(renderComponentRoot(instance).props?.['onUpdate:missing']).toBe(listener)
})

it('inherits component transition hooks on the teleported child', () => {
  const child = createVNode('div')
  const root = createVNode(Teleport, { to: '#target' }, [child])
  const component = () => root
  const vnode = createVNode(component)
  const hooks: TransitionHooks = {
    mode: 'default',
    persisted: false,
    beforeEnter: vi.fn(),
    enter: vi.fn(),
    leave: vi.fn(),
    clone: vi.fn(),
  }
  vnode.transition = hooks
  const instance = {
    type: component,
    vnode,
    propsOptions: [null],
    props: {},
    attrs: {},
  } as unknown as ComponentInternalInstance

  expect(renderComponentRoot(instance)).toBe(root)
  expect(child.transition).toBe(hooks)
})
