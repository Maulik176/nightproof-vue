import { describe, expect, it } from 'vitest'
import { createSSRApp, h, KeepAlive } from '@vue/runtime-dom'
import { renderToString } from '@vue/server-renderer'
import { createApp, nodeOps } from '@vue/runtime-test'
import { nextTick, onUnmounted, reactive, ref } from '@vue/runtime-core'

describe('KeepAlive cache pruning', () => {
  it('prunes an inactive cached component when its include array is mutated', async () => {
    const include = reactive(['First', 'Second'])
    const active = ref(true)
    let unmounted = 0
    const First = {
      name: 'First',
      setup() {
        onUnmounted(() => unmounted++)
        return () => h('span', 'first')
      },
    }
    const Second = { name: 'Second', render: () => h('span', 'second') }
    const app = createApp({
      render: () =>
        h(KeepAlive, { include }, () => h(active.value ? First : Second)),
    })
    app.mount(nodeOps.createElement('div'))
    active.value = false
    await nextTick()
    expect(unmounted).toBe(0)

    include.splice(0, 1)
    await nextTick()
    expect(unmounted).toBe(1)
    app.unmount()
  })
})

describe('KeepAlive include matching', () => {
  it('does not cache a component whose name only contains the include string', async () => {
    const active = ref(true)
    let unmounted = 0
    const UserSettings = {
      name: 'UserSettings',
      setup() {
        onUnmounted(() => unmounted++)
        return () => h('span', 'settings')
      },
    }
    const User = { name: 'User', render: () => h('span', 'user') }
    const app = createApp({
      render: () =>
        h(KeepAlive, { include: 'User' }, () =>
          h(active.value ? UserSettings : User),
        ),
    })
    app.mount(nodeOps.createElement('div'))
    active.value = false
    await nextTick()
    expect(unmounted).toBe(1)
    app.unmount()
  })
})

describe('KeepAlive multiple children', () => {
  it('mounts both components when the default slot has exactly two children', () => {
    const mounted: string[] = []
    const First = {
      setup() {
        mounted.push('first')
        return () => h('span', 'first')
      },
    }
    const Second = {
      setup() {
        mounted.push('second')
        return () => h('span', 'second')
      },
    }
    const app = createApp({
      render: () => h(KeepAlive, null, () => [h(First), h(Second)]),
    })

    app.mount(nodeOps.createElement('div'))
    expect(mounted).toEqual(['first', 'second'])
    expect('KeepAlive should contain exactly one component child.').toHaveBeenWarned()
    app.unmount()
  })
})

describe('KeepAlive server rendering', () => {
  it('renders all children in the default slot on the server', async () => {
    const app = createSSRApp({
      render: () =>
        h(KeepAlive, null, {
          default: () => [h('span', 'first'), h('span', 'second')],
        }),
    })

    const html = await renderToString(app)
    expect(html).toContain('<span>first</span>')
    expect(html).toContain('<span>second</span>')
  })
})
