import { expect, it, vi } from 'vitest'
import { ref } from '@vue/reactivity'
import { initCustomFormatter } from './customFormatter'

it('registers the Vue console formatter in development', () => {
  const window = { devtoolsFormatters: [] as any[] }
  vi.stubGlobal('window', window)
  vi.stubGlobal('__DEV__', true)

  try {
    initCustomFormatter()
    expect(window.devtoolsFormatters).toHaveLength(1)
    expect(window.devtoolsFormatters[0].header({ __isVue: true })).toEqual([
      'div',
      { style: 'color:#3ba776' },
      'VueInstance',
    ])
  } finally {
    vi.unstubAllGlobals()
  }
})

it('previews the contained object of a ref', () => {
  const window = { devtoolsFormatters: [] as any[] }
  vi.stubGlobal('window', window)
  vi.stubGlobal('__DEV__', true)

  try {
    const value = { message: 'hello' }
    initCustomFormatter()
    expect(window.devtoolsFormatters[0].header(ref(value))).toEqual([
      'div',
      {},
      ['span', { style: 'color:#3ba776' }, 'Ref'],
      '<',
      ['object', { object: value }],
      '>',
    ])
  } finally {
    vi.unstubAllGlobals()
  }
})

it('formats an ordinary ref with its label and value', () => {
  const window = { devtoolsFormatters: [] as any[] }
  vi.stubGlobal('window', window)
  vi.stubGlobal('__DEV__', true)

  try {
    initCustomFormatter()
    expect(window.devtoolsFormatters[0].header(ref(42))).toEqual([
      'div',
      {},
      ['span', { style: 'color:#3ba776' }, 'Ref'],
      '<',
      ['span', { style: 'color:#1677ff' }, 42],
      '>',
    ])
  } finally {
    vi.unstubAllGlobals()
  }
})
