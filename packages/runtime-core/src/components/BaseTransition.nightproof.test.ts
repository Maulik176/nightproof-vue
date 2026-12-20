import { expect, it, vi } from 'vitest'
import { nodeOps, render, serializeInner } from '@vue/runtime-test'
import { h, createCommentVNode, createVNode, Fragment, KeepAlive, nextTick } from '../index'
import { PatchFlags } from '@vue/shared'
import { BaseTransition, getTransitionRawChildren } from './BaseTransition'

it('removes the old keyed child when switching back before enter finishes', () => {
  const root = nodeOps.createElement('div')
  const show = (key: string) =>
    render(
      h(BaseTransition, { mode: 'in-out', onEnter: (_el, _done) => {} }, {
        default: () => h('span', { key }, key),
      }),
      root,
    )

  show('a')
  show('b')
  show('a')
  expect(serializeInner(root)).toBe('<span>b</span><span>a</span>')
})

it('shows a child added after a leading comment on update', () => {
  const root = nodeOps.createElement('div')
  const show = (visible: boolean) =>
    render(
      h(BaseTransition, null, {
        default: () =>
          visible
            ? [createCommentVNode('placeholder'), h('span', 'added')]
            : [createCommentVNode('placeholder')],
      }),
      root,
    )

  show(false)
  show(true)
  expect(serializeInner(root)).toBe('<span>added</span>')
})

it('renders the first non-comment child in production with multiple children', () => {
  vi.stubGlobal('__DEV__', false)
  try {
    const root = nodeOps.createElement('div')
    render(
      h(BaseTransition, null, {
        default: () => [
          createCommentVNode('placeholder'),
          h('span', 'first'),
          h('span', 'second'),
        ],
      }),
      root,
    )
    expect(serializeInner(root)).toBe('<span>first</span>')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('waits for the asynchronous leave hook when mixed with a synchronous hook', () => {
  const root = nodeOps.createElement('div')
  const syncHook = vi.fn()
  const afterLeave = vi.fn()
  let finishLeave: (() => void) | undefined
  const show = (visible: boolean) =>
    render(
      h(BaseTransition, {
        onLeave: [syncHook, (_el, done) => { finishLeave = done }],
        onAfterLeave: afterLeave,
      }, {
        default: () => visible ? h('span', 'leaving') : null,
      }),
      root,
    )

  show(true)
  show(false)
  expect(syncHook).toHaveBeenCalledOnce()
  expect(finishLeave).toBeTypeOf('function')
  expect(serializeInner(root)).toContain('<span>leaving</span>')
  expect(afterLeave).not.toHaveBeenCalled()
  finishLeave!()
  expect(serializeInner(root)).not.toContain('<span>leaving</span>')
  expect(afterLeave).toHaveBeenCalledOnce()
})

it('clears the KeepAlive placeholder while preserving its cached child', async () => {
  const root = nodeOps.createElement('div')
  const mounted = vi.fn()
  const A = { mounted, render: () => h('span', 'a') }
  const B = { render: () => h('span', 'b') }
  let finishLeave: (() => void) | undefined
  const show = (component: typeof A | typeof B) => {
    const vnode = h(BaseTransition, {
      mode: 'out-in',
      onLeave: (_el, done) => { finishLeave = done },
    }, {
      default: () => h(KeepAlive, null, [h(component)]),
    })
    render(vnode, root)
    return vnode
  }

  show(A)
  const transition = show(B)
  expect(transition.component!.subTree.children).toBeNull()
  finishLeave!()
  await nextTick()
  expect(serializeInner(root)).toBe('<span>b</span>')

  show(A)
  finishLeave!()
  await nextTick()
  expect(serializeInner(root)).toBe('<span>a</span>')
  expect(mounted).toHaveBeenCalledOnce()
})

it('updates bindings in flattened keyed fragments during optimized rendering', () => {
  const root = nodeOps.createElement('div')
  const show = (title: string) => {
    const children = getTransitionRawChildren([
      createVNode(Fragment, { key: 'first' }, [
        createVNode('span', { key: 'item', title }, 'first'),
      ], PatchFlags.KEYED_FRAGMENT),
      createVNode(Fragment, { key: 'second' }, [
        createVNode('span', { key: 'item' }, 'second'),
      ], PatchFlags.KEYED_FRAGMENT),
    ])
    const vnode = createVNode('div', null, children)
    vnode.dynamicChildren = children
    render(vnode, root)
  }

  show('old')
  show('new')
  expect(serializeInner(root)).toBe('<div><span title="new">first</span><span>second</span></div>')
})

it('renders the transition child after a leading comment', () => {
  const root = nodeOps.createElement('div')
  render(
    h(BaseTransition, null, {
      default: () => [createCommentVNode('placeholder'), h('span', 'visible')],
    }),
    root,
  )
  expect(serializeInner(root)).toBe('<span>visible</span>')
})
