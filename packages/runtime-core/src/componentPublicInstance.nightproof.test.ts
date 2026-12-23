import { describe, expect, it } from 'vitest'
import { RuntimeCompiledPublicInstanceProxyHandlers } from './componentPublicInstance'
import { createApp, defineComponent, h, nodeOps, render } from '@vue/runtime-test'

describe('componentPublicInstance nightproof', () => {
  it('returns undefined for Symbol.unscopables on the runtime compiled proxy handler', () => {
    const handlers: any = RuntimeCompiledPublicInstanceProxyHandlers
    const ctx: any = {}
    expect(handlers.get(ctx, Symbol.unscopables, ctx)).toBeUndefined()
  })

  it('exposes the nearest stateful ancestor as $parent beneath a functional component', () => {
    let childParentIsOuter: boolean | undefined
    let childParentIsNull: boolean | undefined
    let outer: any

    const Child = defineComponent({
      mounted() {
        childParentIsNull = (this as any).$parent === null
        childParentIsOuter = (this as any).$parent === outer
      },
      render() {
        return h('span')
      },
    })
    const Func = () => h(Child)
    const Outer = defineComponent({
      created() {
        outer = this
      },
      render() {
        return h(Func)
      },
    })

    render(h(Outer), nodeOps.createElement('div'))
    expect(childParentIsNull).toBe(false)
    expect(childParentIsOuter).toBe(true)
  })

  it('exposes the custom element host through $host', () => {
    const host = {
      tag: 'host-element',
      _hasShadowRoot: () => false,
      _injectChildStyle: () => {},
    }
    let seen: any
    const Comp = defineComponent({
      mounted() {
        seen = (this as any).$host
      },
      render() {
        return h('span')
      },
    })
    const vnode: any = h(Comp)
    vnode.ce = (instance: any) => {
      instance.ce = host
    }

    render(vnode, nodeOps.createElement('div'))
    expect(seen).toBe(host)
  })

  it('resolves a named css module to its class name mapping', () => {
    const mapping = { red: 'red_hash' }
    let seen: any
    const Comp: any = defineComponent({
      mounted() {
        seen = (this as any).$style
      },
      render() {
        return h('span')
      },
    })
    Comp.__cssModules = { $style: mapping }

    render(h(Comp), nodeOps.createElement('div'))
    expect(seen).toBe(mapping)
  })
})

describe('componentPublicInstance nightproof compat globals', () => {
  it('keeps component this for a detached global method in compat mode', () => {
    let result: boolean | undefined
    const Comp = defineComponent({
      mounted() {
        const fn = (this as any).$whoami
        result = fn() === this
      },
      render() {
        return h('span')
      },
    })
    const app = createApp(Comp)
    app.config.globalProperties.$whoami = function (this: any) {
      return this
    }
    app.mount(nodeOps.createElement('div'))
    expect(result).toBe(true)
  })
})
