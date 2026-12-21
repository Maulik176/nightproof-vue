// @vitest-environment jsdom
import { expect, it } from 'vitest'
import { computed, reactive, readonly, ref, shallowReactive, shallowReadonly } from '@vue/reactivity'
import { initCustomFormatter } from './customFormatter'

it('distinguishes ordinary refs from computed refs in console headers', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    expect(formatter.header(ref(1))[2][2]).toBe('Ref')
    expect(formatter.header(computed(() => 1))[2][2]).toBe('ComputedRef')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('keeps existing console formatters when installing the Vue formatter', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    const existing = { header: () => ['span', {}, 'existing'] }
    const formatters = [existing]
    ;(window as any).devtoolsFormatters = formatters
    initCustomFormatter()
    expect((window as any).devtoolsFormatters).toBe(formatters)
    expect(formatters).toHaveLength(2)
    expect(formatters[0]).toBe(existing)
    expect((formatters[1] as any).__vue_custom_formatter).toBe(true)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('previews a ref after another console formatter is registered', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    const existing = { header: () => null }
    ;(window as any).devtoolsFormatters = [existing]
    initCustomFormatter()
    const formatters = (window as any).devtoolsFormatters
    expect(formatters[0]).toBe(existing)
    expect(formatters).toHaveLength(2)
    expect(formatters[1].header(ref(42))[2][2]).toBe('Ref')
    expect(formatters[1].header(ref(42))[4][2]).toBe(42)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('preserves long escaped strings in ref and component previews', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const value = 'a long "quoted" string\nwith a newline'
    expect(formatter.header(ref(value))[4][2]).toBe(JSON.stringify(value))
    const instance = {
      type: { props: ['title'] },
      props: { title: value },
      data: {},
      setupState: {},
      ctx: {},
    }
    const propsBlock = formatter.body({ __isVue: true, $: instance })[2]
    expect(propsBlock[3][2][3][2]).toBe(JSON.stringify(value))
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('labels shallow and deep reactive objects correctly in the console', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    expect(formatter.header(shallowReactive({ value: 1 }))[2][2]).toBe(
      'ShallowReactive',
    )
    expect(formatter.header(reactive({ value: 1 }))[2][2]).toBe('Reactive')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('includes object-declared boolean props in the component console preview', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { props: { enabled: Boolean } },
      props: { enabled: false },
      data: {},
      setupState: {},
      ctx: {},
    }
    const propsBlock = formatter.body({ __isVue: true, $: instance })[2]
    expect(propsBlock[2][2]).toBe('props')
    expect(propsBlock[3][2][2][2]).toBe('enabled: ')
    expect(propsBlock[3][2][3][2]).toBe(false)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows component props rather than data in the props block', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { props: ['title'] },
      props: { title: 'prop value' },
      data: { count: 42 },
      setupState: {},
      ctx: {},
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const propsBlock = body[2]
    expect(propsBlock[2][2]).toBe('props')
    expect(propsBlock[3][2][2][2]).toBe('title: ')
    expect(propsBlock[3][2][3][2]).toBe('"prop value"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows setup state rather than data in the setup block', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: {},
      props: {},
      data: { count: 42 },
      setupState: { message: 'setup value' },
      ctx: {},
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const setupBlock = body[2]
    expect(setupBlock[2][2]).toBe('setup')
    expect(setupBlock[3][2][2][2]).toBe('message: ')
    expect(setupBlock[3][2][3][2]).toBe('"setup value"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('renders multiple setup return values in the component console body', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: {},
      props: {},
      data: {},
      setupState: { count: 7, message: 'ready' },
      ctx: {},
    }
    const setupBlock = formatter.body({ __isVue: true, $: instance })[2]
    expect(setupBlock[2][2]).toBe('setup')
    expect(setupBlock[3][2][2][2]).toBe('count: ')
    expect(setupBlock[3][2][3][2]).toBe(7)
    expect(setupBlock[3][3][2][2]).toBe('message: ')
    expect(setupBlock[3][3][3][2]).toBe('"ready"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows component data properties in the data block', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: {},
      props: {},
      data: { count: 42 },
      setupState: {},
      ctx: {},
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const dataBlock = body[3]
    expect(dataBlock[2][2]).toBe('data')
    expect(dataBlock[3][2][2][2]).toBe('count: ')
    expect(dataBlock[3][2][3][2]).toBe(42)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('keeps distinct prop values out of the component data section', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { props: ['title'] },
      props: { title: 'from props' },
      data: reactive({ count: 42 }),
      setupState: {},
      ctx: {},
    }
    const dataBlock = formatter.body({ __isVue: true, $: instance })[4]
    expect(dataBlock[2][2]).toBe('data')
    expect(dataBlock[3]).toHaveLength(3)
    expect(dataBlock[3][2][2][2]).toBe('count: ')
    expect(dataBlock[3][2][3][2]).toBe(42)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows computed properties instead of methods in the computed block', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { computed: { total: () => 42 }, methods: { refresh: () => {} } },
      props: {},
      data: {},
      setupState: {},
      ctx: { total: 42, refresh: () => {} },
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const computedBlock = body[4]
    expect(computedBlock[2][2]).toBe('computed')
    expect(computedBlock[3]).toHaveLength(3)
    expect(computedBlock[3][2][2][2]).toBe('total: ')
    expect(computedBlock[3][2][3][2]).toBe(42)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('keeps data properties out of a populated computed section', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { computed: { doubled: () => 84 } },
      props: {},
      data: { count: 42 },
      setupState: {},
      ctx: { doubled: 84 },
    }
    const computedBlock = formatter.body({ __isVue: true, $: instance })[4]
    expect(computedBlock[2][2]).toBe('computed')
    expect(computedBlock[3]).toHaveLength(3)
    expect(computedBlock[3][2][2][2]).toBe('doubled: ')
    expect(computedBlock[3][2][3][2]).toBe(84)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows injected values even when they are not provided by the component', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { inject: ['service'], provide: { other: 'provided' } },
      props: {},
      data: {},
      setupState: {},
      ctx: { service: 'injected value', other: 'not injected' },
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const injectedBlock = body[5]
    expect(injectedBlock[2][2]).toBe('injected')
    expect(injectedBlock[3]).toHaveLength(3)
    expect(injectedBlock[3][2][2][2]).toBe('service: ')
    expect(injectedBlock[3][2][3][2]).toBe('"injected value"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('renders injected values separately from populated props', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { props: ['title'], inject: ['service'] },
      props: { title: 'prop value' },
      data: {},
      setupState: {},
      ctx: { service: 'injected value' },
    }
    const injectedBlock = formatter.body({ __isVue: true, $: instance })[6]
    expect(injectedBlock[2][2]).toBe('injected')
    expect(injectedBlock[3]).toHaveLength(3)
    expect(injectedBlock[3][2][2][2]).toBe('service: ')
    expect(injectedBlock[3][2][3][2]).toBe('"injected value"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows every property in a component data section', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: {},
      props: {},
      data: { count: 42, message: 'hello' },
      setupState: {},
      ctx: {},
    }
    const dataBlock = formatter.body({ __isVue: true, $: instance })[3]
    expect(dataBlock[2][2]).toBe('data')
    expect(dataBlock[3]).toHaveLength(4)
    expect(dataBlock[3][2][2][2]).toBe('count: ')
    expect(dataBlock[3][2][3][2]).toBe(42)
    expect(dataBlock[3][3][2][2]).toBe('message: ')
    expect(dataBlock[3][3][3][2]).toBe('"hello"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows computed and injected properties inherited through extends', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: {
        extends: {
          computed: { total: () => 42 },
          inject: ['service'],
        },
      },
      props: {},
      data: {},
      setupState: {},
      ctx: { total: 42, service: 'inherited service' },
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const computedBlock = body[4]
    expect(computedBlock[2][2]).toBe('computed')
    expect(computedBlock[3][2][2][2]).toBe('total: ')
    expect(computedBlock[3][2][3][2]).toBe(42)
    const injectedBlock = body[5]
    expect(injectedBlock[2][2]).toBe('injected')
    expect(injectedBlock[3][2][2][2]).toBe('service: ')
    expect(injectedBlock[3][2][3][2]).toBe('"inherited service"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('shows computed and injected properties supplied by mixins', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: {
        mixins: [{ computed: { total: () => 42 }, inject: ['service'] }],
      },
      props: {},
      data: {},
      setupState: {},
      ctx: { total: 42, service: 'mixin service' },
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const computedBlock = body[4]
    expect(computedBlock[2][2]).toBe('computed')
    expect(computedBlock[3][2][2][2]).toBe('total: ')
    expect(computedBlock[3][2][3][2]).toBe(42)
    const injectedBlock = body[5]
    expect(injectedBlock[2][2]).toBe('injected')
    expect(injectedBlock[3][2][2][2]).toBe('service: ')
    expect(injectedBlock[3][2][3][2]).toBe('"mixin service"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('expands the internal entry to the inspected component instance', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const parent = { name: 'parent' }
    const instance = {
      type: {},
      props: {},
      data: {},
      setupState: {},
      ctx: {},
      parent,
    }
    const body = formatter.body({ __isVue: true, $: instance })
    const internal = body[body.length - 1]
    expect(internal[2][2]).toBe('$ (internal): ')
    expect(internal[3]).toEqual(['object', { object: instance }])
    expect(internal[3][1].object).toBe(instance)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('allows Vue component entries to be expanded', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    expect(formatter.hasBody({ __isVue: true })).toBe(true)
    expect(formatter.hasBody({})).toBeFalsy()
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('expands object-valued component props rather than repeating their names', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const settings = reactive({ theme: 'dark' })
    const instance = {
      type: { props: ['settings'] },
      props: { settings },
      data: {},
      setupState: {},
      ctx: {},
    }
    const propsBlock = formatter.body({ __isVue: true, $: instance })[2]
    expect(propsBlock[3][2][2][2]).toBe('settings: ')
    expect(propsBlock[3][2][3]).toEqual(['object', { object: settings }])
    expect(propsBlock[3][2][3][1].object).toBe(settings)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('expands a ref containing an object to its original value', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const value = { theme: 'dark' }
    const preview = formatter.header(ref(value))[4]
    expect(preview).toEqual(['object', { object: value }])
    expect(preview[1].object).toBe(value)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('renders null and other fallback values in ref previews', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    expect(formatter.header(ref(null))[4][2]).toBe('null')
    expect(formatter.header(ref(undefined))[4][2]).toBe('undefined')
    expect(formatter.header(ref(Symbol('value')))[4][2]).toBe('Symbol(value)')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('preserves both boolean values in ref previews', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    expect(formatter.header(ref(true))[4][2]).toBe(true)
    expect(formatter.header(ref(false))[4][2]).toBe(false)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('preserves positive and negative numeric ref previews', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    expect(formatter.header(ref(12.5))[4][2]).toBe(12.5)
    expect(formatter.header(ref(-12.5))[4][2]).toBe(-12.5)
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('only shows declared keys when an inject array contains inject', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    const instance = {
      type: { inject: ['inject'] },
      props: {},
      data: {},
      setupState: {},
      ctx: { inject: 'provided', unrelated: 'not provided' },
    }
    const injectedBlock = formatter.body({ __isVue: true, $: instance })[5]
    expect(injectedBlock[2][2]).toBe('injected')
    expect(injectedBlock[3]).toHaveLength(3)
    expect(injectedBlock[3][2][2][2]).toBe('inject: ')
    expect(injectedBlock[3][2][3][2]).toBe('"provided"')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})

it('labels shallow and deep readonly objects correctly in the console', () => {
  const previous = (window as any).devtoolsFormatters
  try {
    ;(window as any).devtoolsFormatters = []
    initCustomFormatter()
    const formatter = (window as any).devtoolsFormatters[0]
    expect(formatter.header(shallowReadonly({ value: 1 }))[2][2]).toBe(
      'ShallowReadonly',
    )
    expect(formatter.header(readonly({ value: 1 }))[2][2]).toBe('Readonly')
  } finally {
    ;(window as any).devtoolsFormatters = previous
  }
})
