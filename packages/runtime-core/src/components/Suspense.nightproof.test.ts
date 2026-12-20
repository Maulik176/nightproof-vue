import { expect, it, vi } from 'vitest'
import { BaseTransition, Suspense, h, nextTick, ref } from '@vue/runtime-core'
import { nodeOps, render, serializeInner } from '@vue/runtime-test'

it('renders a nested fallback without holding the parent when suspensible is false', () => {
  const root = nodeOps.createElement('div')
  const Async = {
    setup() {
      return new Promise<() => ReturnType<typeof h>>(() => {})
    },
  }

  try {
    render(h(Suspense, null, {
      default: () => h('div', [
        h('span', 'parent content'),
        h(Suspense, { suspensible: false }, {
          default: () => h(Async),
          fallback: () => h('div', 'nested fallback'),
        }),
      ]),
      fallback: () => h('div', 'parent fallback'),
    }), root)
    expect(serializeInner(root)).toBe('<div><span>parent content</span><div>nested fallback</div></div>')
  } finally {
    render(null, root)
  }
})

it('mounts the latest fallback after an out-in leave finishes', async () => {
  const root = nodeOps.createElement('div')
  const pending = ref(false)
  const message = ref('old')
  let finishLeave: (() => void) | undefined
  const Async = {
    setup() {
      return new Promise<() => ReturnType<typeof h>>(() => {})
    },
  }
  const App = {
    setup() {
      return () =>
        h(BaseTransition, {
          mode: 'out-in',
          onLeave: (_el: unknown, done: () => void) => { finishLeave = done },
        }, {
          default: () => h(Suspense, { timeout: 0 }, {
            default: () => pending.value ? h(Async) : h('div', 'ready'),
            fallback: () => h('div', message.value),
          }),
        })
    },
  }

  try {
    render(h(App), root)
    expect(serializeInner(root)).toBe('<div>ready</div>')
    pending.value = true
    await nextTick()
    expect(finishLeave).toBeDefined()
    message.value = 'updated'
    await nextTick()
    finishLeave!()
    await nextTick()
    expect(serializeInner(root)).toBe('<div>updated</div>')
  } finally {
    render(null, root)
  }
})

it('shows the fallback immediately after an out-in leave while async content remains pending', async () => {
  const root = nodeOps.createElement('div')
  const pending = ref(false)
  let finishLeave: (() => void) | undefined
  const Async = {
    setup() {
      return new Promise<() => ReturnType<typeof h>>(() => {})
    },
  }
  const App = {
    setup() {
      return () =>
        h(BaseTransition, {
          mode: 'out-in',
          onLeave: (_el: unknown, done: () => void) => { finishLeave = done },
        }, {
          default: () => h(Suspense, { timeout: 0 }, {
            default: () => pending.value ? h(Async) : h('div', 'ready'),
            fallback: () => h('div', 'loading'),
          }),
        })
    },
  }

  try {
    render(h(App), root)
    pending.value = true
    await nextTick()
    expect(finishLeave).toBeDefined()
    expect(serializeInner(root)).toBe('<div>ready</div>')
    finishLeave!()
    await nextTick()
    expect(serializeInner(root)).toBe('<div>loading</div>')
  } finally {
    render(null, root)
  }
})

it('switches to fallback after a string timeout when replacing resolved content', async () => {
  vi.useFakeTimers()
  const root = nodeOps.createElement('div')
  const pending = ref(false)
  const Async = {
    setup() {
      return new Promise<() => ReturnType<typeof h>>(() => {})
    },
  }
  const App = {
    setup() {
      return () =>
        h(Suspense, { timeout: '100' }, {
          default: () => pending.value ? h(Async) : h('div', 'ready'),
          fallback: () => h('div', 'loading'),
        })
    },
  }

  try {
    render(h(App), root)
    expect(serializeInner(root)).toBe('<div>ready</div>')
    pending.value = true
    await nextTick()
    expect(serializeInner(root)).toBe('<div>ready</div>')
    vi.advanceTimersByTime(99)
    await nextTick()
    expect(serializeInner(root)).toBe('<div>ready</div>')
    vi.advanceTimersByTime(1)
    await nextTick()
    expect(serializeInner(root)).toBe('<div>loading</div>')
  } finally {
    render(null, root)
    vi.useRealTimers()
  }
})
