import { expect, it, vi } from 'vitest'

it('hydrates promptly using the idle callback fallback', async () => {
  vi.useFakeTimers()
  vi.stubGlobal('requestIdleCallback', undefined)
  vi.resetModules()
  try {
    const { hydrateOnIdle } = await import('./hydrationStrategies')
    const hydrate = vi.fn()
    hydrateOnIdle()(hydrate, () => {})

    expect(hydrate).not.toHaveBeenCalled()
    vi.advanceTimersByTime(1)
    expect(hydrate).toHaveBeenCalledTimes(1)
  } finally {
    vi.unstubAllGlobals()
    vi.useRealTimers()
    vi.resetModules()
  }
})

it('uses a ten second default idle timeout', async () => {
  const requestIdleCallback = vi.fn(() => 1)
  vi.stubGlobal('requestIdleCallback', requestIdleCallback)
  vi.resetModules()
  try {
    const { hydrateOnIdle } = await import('./hydrationStrategies')
    const hydrate = vi.fn()
    hydrateOnIdle()(hydrate, () => {})

    expect(requestIdleCallback).toHaveBeenCalledWith(hydrate, {
      timeout: 10000,
    })
  } finally {
    vi.unstubAllGlobals()
    vi.resetModules()
  }
})
