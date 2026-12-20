import { expect, it, vi } from 'vitest'
import { reactive, toRaw } from '@vue/reactivity'
import { initCustomFormatter } from './customFormatter'

it('preserves reactive values in component property sections', () => {
  const window = { devtoolsFormatters: [] as any[] }
  vi.stubGlobal('window', window)
  try {
    initCustomFormatter()
    const formatter = window.devtoolsFormatters[0]
    const value = reactive({ message: 'hello' })
    const body = formatter.body({
      __isVue: true,
      $: {
        type: { props: ['item'] },
        props: { item: value },
        setupState: {},
        data: {},
        ctx: {},
      },
    })
    const formattedValue = body[2][3][2][3]
    expect(formattedValue).toEqual(['object', { object: value }])
    expect(formattedValue[1].object).toBe(value)
    expect(formatter.header(formattedValue[1].object)[2][2]).toBe('Reactive')
    expect(formatter.header(value)[4][1].object).toBe(toRaw(value))
  } finally {
    vi.unstubAllGlobals()
  }
})

it('formats setup state separately from component data', () => {
  const window = { devtoolsFormatters: [] as any[] }
  vi.stubGlobal('window', window)
  try {
    initCustomFormatter()
    const formatter = window.devtoolsFormatters[0]
    const body = formatter.body({
      __isVue: true,
      $: {
        type: {},
        setupState: { setupMessage: 'from setup' },
        data: { dataMessage: 'from data' },
        ctx: {},
      },
    })
    expect(body[2][2][2]).toBe('setup')
    expect(body[2][3][2][2][2]).toBe('setupMessage: ')
    expect(body[2][3][2][3][2]).toBe('"from setup"')
    expect(body[3][2][2]).toBe('data')
    expect(body[3][3][2][2][2]).toBe('dataMessage: ')
  } finally {
    vi.unstubAllGlobals()
  }
})
