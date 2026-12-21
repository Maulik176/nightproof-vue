// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import {
  createSSRApp,
  createVNode,
  Fragment,
  createElementBlock,
  openBlock,
  createStaticVNode,
  createTextVNode,
  defineComponent,
  h,
  nextTick,
  ref,
} from '@vue/runtime-dom'

it('attaches click handlers during optimized production hydration', () => {
  vi.stubGlobal('__DEV__', false)
  vi.stubGlobal('__FEATURE_PROD_HYDRATION_MISMATCH_DETAILS__', false)
  const onClick = vi.fn()
  const container = document.createElement('div')
  container.innerHTML = '<button>click</button>'
  const button = container.firstElementChild as HTMLButtonElement
  const app = createSSRApp({
    render: () => (openBlock(), createElementBlock('button', { onClick }, 'click')),
  })

  try {
    app.mount(container)
    button.click()
    expect(container.firstElementChild).toBe(button)
    expect(onClick).toHaveBeenCalledOnce()
  } finally {
    app.unmount()
    vi.unstubAllGlobals()
  }
})

it('preserves surrounding spaces when correcting mismatched hydrated text', () => {
  const container = document.createElement('div')
  container.innerHTML = '<div>server</div>'
  const app = createSSRApp({
    render: () => h('div', [createTextVNode(' client ')]),
  })

  app.mount(container)

  expect(container.firstChild?.textContent).toBe(' client ')
  expect('Hydration text mismatch in').toHaveBeenWarned()
  app.unmount()
})

it('hydrates the sibling after fragment-wrapped static content in place', () => {
  const container = document.createElement('div')
  container.innerHTML = '<div><!--[--><span>static</span><!--]--><p>after</p></div>'
  const sibling = container.querySelector('p')
  const app = createSSRApp({
    render: () => h('div', [createStaticVNode('<span>static</span>', 1), h('p', 'after')]),
  })

  app.mount(container)

  expect(container.querySelector('p')).toBe(sibling)
  expect(container.innerHTML).toBe('<div><!--[--><span>static</span><!--]--><p>after</p></div>')
  app.unmount()
})

it('applies outer and inner fragment slot scopes to missing hydrated children', () => {
  const inner = createVNode(Fragment, null, [h('span', 'child')])
  inner.slotScopeIds = ['data-v-inner-s']
  const outer = createVNode(Fragment, null, [inner])
  outer.slotScopeIds = ['data-v-outer-s']
  const container = document.createElement('div')
  container.innerHTML = '<!--[--><!--[--><!--]--><!--]-->'
  const app = createSSRApp({ render: () => outer })

  app.mount(container)

  const child = container.querySelector('span')!
  expect(child.hasAttribute('data-v-outer-s')).toBe(true)
  expect(child.hasAttribute('data-v-inner-s')).toBe(true)
  expect('Hydration children mismatch').toHaveBeenWarned()
  app.unmount()
})

it('keeps an initially empty hydrated slot text before its following element', async () => {
  const text = ref('')
  const Child = defineComponent({
    setup(_, { slots }) {
      return () => h('div', slots.default?.())
    },
  })
  const container = document.createElement('div')
  container.innerHTML = '<div><span>after</span></div>'
  const app = createSSRApp({
    render: () =>
      h(Child, null, {
        default: () => [createTextVNode(text.value), h('span', 'after')],
      }),
  })

  app.mount(container)
  text.value = 'before'
  await nextTick()

  expect(container.innerHTML).toBe('<div>before<span>after</span></div>')
  app.unmount()
})
