import { expect, it } from 'vitest'
import { ShapeFlags } from '@vue/shared'
import { setRef } from './rendererTemplateRef'
import { cloneVNode, defineAsyncComponent, h, KeepAlive, nextTick, nodeOps, ref, render, shallowRef } from '@vue/runtime-test'

it('clears the previous second merged ref when only that ref changes', async () => {
  const root = nodeOps.createElement('div')
  const first = shallowRef()
  const previous = shallowRef()
  const replacement = shallowRef()
  const changed = ref(false)
  const Comp = {
    render() {
      return cloneVNode(
        h('span', { ref: first }),
        { ref: changed.value ? replacement : previous },
        true,
      )
    },
  }

  render(h(Comp), root)
  const el = root.children[0]
  expect(previous.value === el).toBe(true)

  changed.value = true
  await nextTick()
  expect(previous.value === null).toBe(true)
  expect(first.value === el).toBe(true)
  expect(replacement.value === el).toBe(true)
})

it('restores the inner ref for a kept-alive async vnode without the should-cache flag', async () => {
  const root = nodeOps.createElement('div')
  const shown = ref(true)
  const componentRef = shallowRef()
  const Inner = { render: () => h('span') }
  const Async = defineAsyncComponent(() => Promise.resolve(Inner))
  let vnode: ReturnType<typeof h>
  const App = {
    render() {
      return h(KeepAlive, null, () => {
        if (!shown.value) return null
        vnode = h(Async, { ref: componentRef })
        return vnode
      })
    },
  }

  render(h(App), root)
  await new Promise(resolve => setTimeout(resolve, 0))
  await nextTick()
  const instance = componentRef.value
  expect(instance != null).toBe(true)
  shown.value = false
  await nextTick()
  shown.value = true
  await nextTick()
  expect(componentRef.value === instance).toBe(true)

  componentRef.value = null
  vnode!.shapeFlag &= ~ShapeFlags.COMPONENT_SHOULD_KEEP_ALIVE
  expect(Boolean(vnode!.shapeFlag & ShapeFlags.COMPONENT_KEPT_ALIVE)).toBe(true)
  setRef(vnode!.ref!, null, null, vnode!)
  await nextTick()
  expect(componentRef.value === instance).toBe(true)
})

it('clears an async loading component ref when its cached wrapper is removed', async () => {
  const root = nodeOps.createElement('div')
  const shown = ref(true)
  const componentRef = shallowRef()
  const Async = defineAsyncComponent({
    loader: () => new Promise(() => {}),
    loadingComponent: { render: () => h('span') },
    delay: 0,
  })
  const App = {
    render() {
      return h(KeepAlive, null, () =>
        shown.value ? h(Async, { ref: componentRef }) : null,
      )
    },
  }

  render(h(App), root)
  expect(componentRef.value != null).toBe(true)
  shown.value = false
  await nextTick()
  expect(componentRef.value === null).toBe(true)
})

it('includes the first element in a string ref collection', () => {
  const root = nodeOps.createElement('div')
  const App = {
    render: () => h('div', [h('span', { ref: 'items', ref_for: true })]),
  }
  const vnode = h(App)
  render(vnode, root)
  const items = vnode.component!.refs.items as unknown[]
  expect(items.length).toBe(1)
  expect(items[0] === (root.children[0] as any).children[0]).toBe(true)
})

it('retains the unchanged list element in the ref array when its sibling is removed', async () => {
  const root = nodeOps.createElement('div')
  const count = ref(2)
  const elements = shallowRef([])
  // The unchanged row does not re-render and re-register its element.
  const Row = { render: () => h('span', { ref: elements, ref_for: true }) }
  const List = {
    render: () => h('div', [1, 2].slice(0, count.value).map(key => h(Row, { key }))),
  }

  render(h(List), root)
  expect(elements.value).toHaveLength(2)
  const first = elements.value[0]
  count.value = 1
  await nextTick()
  expect(elements.value).toHaveLength(1)
  expect(elements.value[0] === first).toBe(true)
})
