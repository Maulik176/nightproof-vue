import { expect, it, vi } from 'vitest'
import { reactive, ref, watch } from './index'

it('calls a mixed-source watcher when its reactive source mutates', () => {
  const state = reactive({ count: 0 })
  const other = ref(1)
  const callback = vi.fn()

  watch([state, other], callback)
  state.count++

  expect(callback).toHaveBeenCalledTimes(1)
  expect(callback.mock.calls[0][0]).toEqual([state, 1])
})

it('calls a multiple-ref watcher when either ref changes independently', () => {
  const first = ref(0)
  const second = ref(10)
  const callback = vi.fn()

  watch([first, second], callback)
  first.value++

  expect(callback).toHaveBeenCalledTimes(1)
  expect(callback.mock.calls[0][0]).toEqual([1, 10])
  expect(callback.mock.calls[0][1]).toEqual([0, 10])

  second.value++

  expect(callback).toHaveBeenCalledTimes(2)
  expect(callback.mock.calls[1][0]).toEqual([1, 11])
  expect(callback.mock.calls[1][1]).toEqual([1, 10])
})

it('evaluates and tracks a getter in an array of watch sources', () => {
  const count = ref(0)
  const callback = vi.fn()

  watch([() => count.value], callback)
  count.value++

  expect(callback).toHaveBeenCalledTimes(1)
  expect(callback.mock.calls[0][0]).toEqual([1])
  expect(callback.mock.calls[0][1]).toEqual([0])
})
