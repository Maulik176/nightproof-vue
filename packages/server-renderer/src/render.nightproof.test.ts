import { expect, test } from 'vitest'
import { Fragment, Teleport, createApp, createVNode, getCurrentInstance, h } from 'vue'
import type { PushFn, SSRContext } from './render'
import { renderToString } from './renderToString'

test('functional root preserves the exact casing of a mixed-case scope attribute', async () => {
  const Child = () => h('custom-element', { id: 'target' }, 'content')
  const Parent = {
    render: () => h(Child, { 'data-v-AbC123': '' }),
  }

  expect(await renderToString(createApp(Parent))).toBe(
    `<custom-element id="target" data-v-AbC123>content</custom-element>`,
  )
})

test('component without a template or render function renders a placeholder comment', async () => {
  const Empty = {}
  const Parent = {
    render: () => h('main', [h('span', 'before'), h(Empty), h('span', 'after')]),
  }

  expect(await renderToString(createApp(Parent))).toBe(
    '<main><span>before</span><!----><span>after</span></main>',
  )
  expect('Component <Anonymous> is missing template or render function.').toHaveBeenWarned()
})

test('instance SSR renderer takes precedence over component SSR renderer', async () => {
  const Component = {
    ssrRender(_ctx: unknown, push: PushFn) {
      push('<div>component</div>')
    },
    setup() {
      getCurrentInstance()!.ssrRender = (_ctx: unknown, push: PushFn) => {
        push('<div>instance</div>')
      }
    },
  }

  expect(await renderToString(createApp(Component))).toBe('<div>instance</div>')
})

test('fragment renders multiple slot scope IDs as separate attributes', async () => {
  const Parent = {
    render() {
      const fragment = h(Fragment, [h('div', 'content')])
      fragment.slotScopeIds = ['data-v-first-s', 'data-v-second-s']
      return fragment
    },
  }

  expect(await renderToString(createApp(Parent))).toBe(
    '<!--[--><div data-v-first-s data-v-second-s>content</div><!--]-->',
  )
})

test('bare disabled teleport renders its children in place', async () => {
  const context: SSRContext = {}
  const Parent = {
    render: () =>
      createVNode(Teleport, { to: '#target', disabled: '' }, [
        h('span', 'content'),
      ]),
  }

  expect(await renderToString(createApp(Parent), context)).toBe(
    '<!--teleport start--><span>content</span><!--teleport end-->',
  )
  expect(context.teleports?.['#target']).toBe(
    '<!--teleport start anchor--><!--teleport anchor-->',
  )
})

test('functional root without props retains a passed scoped style attribute', async () => {
  const Child = () => h('div', 'content')
  const Parent = {
    render: () => h(Child, { 'data-v-example': '' }),
  }

  expect(await renderToString(createApp(Parent))).toBe(
    `<div data-v-example>content</div>`,
  )
})
