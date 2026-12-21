import { expect, it, vi } from 'vitest'
import { initVModelForSSR, vModelDynamic, vModelText } from './vModel'

it('does not add a text value prop to a dynamic select during SSR', () => {
  initVModelForSSR()
  const binding = { value: 'second', modifiers: {} } as any
  const vnode = { type: 'select', props: null } as any

  expect(vModelDynamic.getSSRProps!(binding, vnode)).toBeUndefined()
})

it('does not treat normalized textarea line endings as a hydration edit', () => {
  const container = document.createElement('div')
  const textarea = document.createElement('textarea')
  textarea.defaultValue = 'first\r\nsecond'
  container.appendChild(textarea)
  const assign = vi.fn()
  const binding = { value: 'model value', modifiers: {} } as any
  const vnode = { props: { 'onUpdate:modelValue': assign } } as any

  expect(textarea.defaultValue).toBe('first\r\nsecond')
  expect(textarea.value).toBe('first\nsecond')
  ;(vModelText.created as Function)(textarea, binding, vnode, null)
  ;(vModelText.mounted as Function)(textarea, binding, vnode, null)

  expect(assign).not.toHaveBeenCalled()
  expect(textarea.value).toBe('model value')
})

it('preserves focused lazy input until its model changes', () => {
  const input = document.createElement('input')
  document.body.appendChild(input)
  try {
    const vnode = { props: { 'onUpdate:modelValue': vi.fn() } } as any
    const binding = { value: 'initial', oldValue: 'initial', modifiers: { lazy: true } } as any
    ;(vModelText.created as Function)(input, binding, vnode, null)
    ;(vModelText.mounted as Function)(input, binding, vnode, null)
    input.focus()
    input.value = 'uncommitted'
    ;(vModelText.beforeUpdate as Function)(input, binding, vnode, null)
    expect(input.value).toBe('uncommitted')

    binding.value = 'updated model'
    ;(vModelText.beforeUpdate as Function)(input, binding, vnode, null)
    expect(input.value).toBe('updated model')
  } finally {
    input.remove()
  }
})

it('preserves textarea text entered before hydration', () => {
  const container = document.createElement('div')
  const textarea = document.createElement('textarea')
  textarea.defaultValue = 'server value'
  container.appendChild(textarea)
  textarea.value = 'user input'
  const assign = vi.fn()
  const binding = { value: 'server value', modifiers: {} } as any
  const vnode = { props: { 'onUpdate:modelValue': assign } } as any

  ;(vModelText.created as Function)(textarea, binding, vnode, null)
  ;(vModelText.mounted as Function)(textarea, binding, vnode, null)

  expect(assign).toHaveBeenCalledWith('user input')
  expect(textarea.value).toBe('user input')
})
