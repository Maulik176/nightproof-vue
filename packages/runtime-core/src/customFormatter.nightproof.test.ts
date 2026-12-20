import { expect, it, vi } from 'vitest'
import { initCustomFormatter } from './customFormatter'

it('preserves existing DevTools formatters when registering Vue', () => {
  const existing = { header: () => ['div', {}, 'existing'] }
  const formatters: any[] = [existing]
  const window = { devtoolsFormatters: formatters }
  vi.stubGlobal('window', window)
  try {
    initCustomFormatter()
    expect(window.devtoolsFormatters).toBe(formatters)
    expect(window.devtoolsFormatters).toHaveLength(2)
    expect(window.devtoolsFormatters[0]).toBe(existing)
    expect(window.devtoolsFormatters[0].header({})).toEqual([
      'div',
      {},
      'existing',
    ])
    expect(window.devtoolsFormatters[1].header({ __isVue: true })).toEqual([
      'div',
      { style: 'color:#3ba776' },
      'VueInstance',
    ])
  } finally {
    vi.unstubAllGlobals()
  }
})

it('shows actual props rather than component data in the props block', () => {
  const window = { devtoolsFormatters: [] as any[] }
  vi.stubGlobal('window', window)
  try {
    initCustomFormatter()
    const instance = {
      type: { props: { message: String } },
      props: { message: 'from props' },
      data: { message: 'from data' },
      setupState: {},
      ctx: {},
    }
    const body = window.devtoolsFormatters[0].body({
      __isVue: true,
      $: instance,
    })
    expect(body[2][2][2]).toBe('props')
    expect(body[2][3][2][2][2]).toBe('message: ')
    expect(body[2][3][2][3][2]).toBe('"from props"')
  } finally {
    vi.unstubAllGlobals()
  }
})
