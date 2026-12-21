// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { createApp, h } from '@vue/runtime-dom'
import { createCompatVue, installAppCompatProperties } from './global'
import { globalCompatConfig } from './compatConfig'

it('mounts the legacy root inside the element matching the selector', () => {
  const Vue = createCompatVue(createApp, createApp)
  const target = document.createElement('section')
  target.id = 'legacy-mount-target'
  document.body.appendChild(target)
  const previous = globalCompatConfig.GLOBAL_MOUNT
  Vue.configureCompat({ GLOBAL_MOUNT: 'suppress-warning' })
  try {
    new Vue({ render: () => h('span', 'mounted here') }).$mount('#legacy-mount-target')
    expect(target.textContent).toBe('mounted here')
  } finally {
    globalCompatConfig.GLOBAL_MOUNT = previous
    target.remove()
  }
})

it('mounts descendants in the MathML namespace inside a MathML container', () => {
  const mathml = 'http://www.w3.org/1998/Math/MathML'
  const target = document.createElementNS(mathml, 'math')
  const previousMathMLElement = Object.getOwnPropertyDescriptor(globalThis, 'MathMLElement')
  Object.defineProperty(globalThis, 'MathMLElement', {
    configurable: true,
    value: class {
      static [Symbol.hasInstance](value: unknown) {
        return value instanceof Element && value.namespaceURI === mathml
      }
    },
  })
  const previous = globalCompatConfig.GLOBAL_MOUNT
  try {
    const Vue = createCompatVue(createApp, createApp)
    Vue.configureCompat({ GLOBAL_MOUNT: 'suppress-warning' })
    new Vue({ render: () => h('mrow', [h('mi', 'x')]) }).$mount(target)
    expect(target.firstElementChild?.namespaceURI).toBe(mathml)
    expect(target.firstElementChild?.firstElementChild?.namespaceURI).toBe(mathml)
  } finally {
    globalCompatConfig.GLOBAL_MOUNT = previous
    if (previousMathMLElement) {
      Object.defineProperty(globalThis, 'MathMLElement', previousMathMLElement)
    } else {
      Reflect.deleteProperty(globalThis, 'MathMLElement')
    }
    target.remove()
  }
})

it('forwards all Vue.use options to an object plugin install method', () => {
  const createApp = (() => ({ config: {} })) as any
  const Vue = createCompatVue(createApp, createApp)
  const install = vi.fn()
  const options = { enabled: true }

  expect(Vue.use({ install }, options, 'extra')).toBe(Vue)
  expect(install).toHaveBeenCalledOnce()
  expect(install).toHaveBeenCalledWith(Vue, options, 'extra')
})

it('registers the supplied global mixin and returns Vue', () => {
  const mixin = vi.fn()
  const createApp = (() => ({ config: {}, mixin })) as any
  const Vue = createCompatVue(createApp, createApp)
  const options = { created: vi.fn(), methods: { greet: vi.fn() } }

  expect(Vue.mixin(options)).toBe(Vue)
  expect(mixin).toHaveBeenCalledOnce()
  expect(mixin).toHaveBeenCalledWith(options)
})

it('copies Vue global mixins into newly initialized apps', () => {
  const context = () => ({ mixins: [] as any[], components: {}, directives: {}, filters: {} })
  const createApp = (() => {
    const app = { config: {}, _context: context(), mixin(mixin: any) { this._context.mixins.push(mixin) } }
    return app
  }) as any
  const Vue = createCompatVue(createApp, createApp)
  const mixin = { created: vi.fn() }
  Vue.mixin(mixin)

  const app = createApp()
  installAppCompatProperties(app, app._context, vi.fn())

  expect(app._context.mixins).toEqual([mixin])
})

it('returns a globally registered component when looked up by name', () => {
  const components: Record<string, any> = {}
  const component = (name: string, definition?: any) => {
    if (definition) components[name] = definition
    return components[name]
  }
  const createApp = (() => ({ config: {}, component })) as any
  const Vue = createCompatVue(createApp, createApp)
  const definition = { render: () => null }

  expect(Vue.component('NightproofComponent', definition)).toBe(Vue)
  expect(Vue.component('NightproofComponent')).toBe(definition)
})

it('returns a globally registered directive when looked up by name', () => {
  const directives: Record<string, any> = {}
  const directive = (name: string, definition?: any) => {
    if (definition) directives[name] = definition
    return directives[name]
  }
  const createApp = (() => ({ config: {}, directive })) as any
  const Vue = createCompatVue(createApp, createApp)
  const definition = { mounted: vi.fn() }

  expect(Vue.directive('nightproof-directive', definition)).toBe(Vue)
  expect(Vue.directive('nightproof-directive')).toBe(definition)
})

it('preserves component options when extending a constructor', () => {
  const createApp = (() => ({ config: {} })) as any
  const Vue = createCompatVue(createApp, createApp)
  const previous = globalCompatConfig.GLOBAL_EXTEND
  Vue.configureCompat({ GLOBAL_EXTEND: 'suppress-warning' })
  try {
    const render = () => null
    const Original = Vue.extend({ name: 'ExtendedComponent', render })
    const Extended = Vue.extend(Original as any)

    expect(Extended.options.name).toBe('ExtendedComponent')
    expect(Extended.options.render).toBe(render)
  } finally {
    globalCompatConfig.GLOBAL_EXTEND = previous
  }
})

it('copies inherited array options when extending a constructor', () => {
  const createApp = (() => ({ config: {} })) as any
  const Vue = createCompatVue(createApp, createApp)
  const previous = globalCompatConfig.GLOBAL_EXTEND
  Vue.configureCompat({ GLOBAL_EXTEND: 'suppress-warning' })
  try {
    const Parent = Vue.extend({})
    const values = ['first', 'second']
    ;(Parent.options as any).nightproofValues = values
    const Child = Parent.extend({})

    expect((Child.options as any).nightproofValues).toEqual(values)
    expect((Child.options as any).nightproofValues).not.toBe(values)
  } finally {
    globalCompatConfig.GLOBAL_EXTEND = previous
  }
})

it('inherits Vue prototype properties on extended constructor prototypes', () => {
  const createApp = (() => ({ config: {} })) as any
  const Vue = createCompatVue(createApp, createApp)
  const previous = globalCompatConfig.GLOBAL_EXTEND
  Vue.configureCompat({ GLOBAL_EXTEND: 'suppress-warning' })
  try {
    const Extended = Vue.extend({})
    const property = { message: 'inherited' }
    ;(Vue.prototype as any).nightproofProperty = property

    expect((Extended.prototype as any).nightproofProperty).toBe(property)
  } finally {
    globalCompatConfig.GLOBAL_EXTEND = previous
  }
})

it('exposes properties installed by legacy app prototype plugins', () => {
  const context = () => ({ mixins: [], components: {}, directives: {}, filters: {} })
  const createApp = (() => ({ config: {}, _context: context() })) as any
  const Vue = createCompatVue(createApp, createApp)
  const previous = globalCompatConfig.GLOBAL_PROTOTYPE
  Vue.configureCompat({ GLOBAL_PROTOTYPE: 'suppress-warning' })
  try {
    const app = createApp()
    installAppCompatProperties(app, app._context, vi.fn())
    const property = { message: 'from plugin' }
    const plugin = (legacyApp: any) => {
      legacyApp.prototype.$nightproof = property
    }
    plugin(app)

    expect(app.config.globalProperties.$nightproof).toBe(property)
  } finally {
    globalCompatConfig.GLOBAL_PROTOTYPE = previous
  }
})

it('calls beforeDestroy when a legacy instance is destroyed before mounting', () => {
  const Vue = createCompatVue(createApp, createApp)
  const beforeDestroy = vi.fn()
  const previous = {
    GLOBAL_MOUNT: globalCompatConfig.GLOBAL_MOUNT,
    INSTANCE_DESTROY: globalCompatConfig.INSTANCE_DESTROY,
    OPTIONS_BEFORE_DESTROY: globalCompatConfig.OPTIONS_BEFORE_DESTROY,
  }
  Vue.configureCompat({
    GLOBAL_MOUNT: 'suppress-warning',
    INSTANCE_DESTROY: 'suppress-warning',
    OPTIONS_BEFORE_DESTROY: 'suppress-warning',
  })
  try {
    const vm = new Vue({ beforeDestroy })

    expect(beforeDestroy).not.toHaveBeenCalled()
    vm.$destroy()
    expect(beforeDestroy).toHaveBeenCalledOnce()
  } finally {
    Object.assign(globalCompatConfig, previous)
  }
})

it('forwards all Vue.use options to a function plugin', () => {
  const createApp = (() => ({ config: {} })) as any
  const Vue = createCompatVue(createApp, createApp)
  const plugin = vi.fn()
  const options = { enabled: true }

  expect(Vue.use(plugin, options, 'extra')).toBe(Vue)
  expect(plugin).toHaveBeenCalledOnce()
  expect(plugin).toHaveBeenCalledWith(Vue, options, 'extra')
})
