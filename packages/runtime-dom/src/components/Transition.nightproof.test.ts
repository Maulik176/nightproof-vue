// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { resolveTransitionProps } from './Transition'

it('uses appear hooks and classes for an initial appearance', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    const onAppear = vi.fn((_el: Element, _done: () => void) => {})
    const onEnter = vi.fn()
    const props = resolveTransitionProps({
      appearFromClass: 'appear-from',
      appearToClass: 'appear-to',
      enterToClass: 'enter-to',
      onAppear,
      onEnter,
    })

    expect(typeof props.onBeforeAppear).toBe('function')
    if (typeof props.onBeforeAppear === 'function') props.onBeforeAppear(el)
    expect(typeof props.onAppear).toBe('function')
    if (typeof props.onAppear === 'function') props.onAppear(el, vi.fn())
    expect(onAppear).toHaveBeenCalledTimes(1)
    expect(onEnter).not.toHaveBeenCalled()
    vi.advanceTimersByTime(32)
    expect(el.classList.contains('appear-from')).toBe(false)
    expect(el.classList.contains('appear-to')).toBe(true)
    expect(el.classList.contains('enter-to')).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it('ignores a bubbling child transition end until the parent ends', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    const child = document.createElement('span')
    el.appendChild(child)
    el.style.transitionDuration = '1s'
    el.style.transitionDelay = '0s'
    const done = vi.fn()
    const props = resolveTransitionProps({})

    expect(typeof props.onBeforeEnter).toBe('function')
    if (typeof props.onBeforeEnter === 'function') props.onBeforeEnter(el)
    expect(typeof props.onEnter).toBe('function')
    if (typeof props.onEnter === 'function') props.onEnter(el, done)
    vi.advanceTimersByTime(32)
    expect(el.classList.contains('v-enter-active')).toBe(true)
    expect(el.classList.contains('v-enter-to')).toBe(true)

    child.dispatchEvent(new Event('transitionend', { bubbles: true }))
    expect(done).not.toHaveBeenCalled()
    expect(el.classList.contains('v-enter-active')).toBe(true)
    expect(el.classList.contains('v-enter-to')).toBe(true)

    el.dispatchEvent(new Event('transitionend', { bubbles: true }))
    expect(done).toHaveBeenCalledTimes(1)
    expect(el.classList.contains('v-enter-active')).toBe(false)
    expect(el.classList.contains('v-enter-to')).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it('keeps a CSS-only enter transition active until its timeout', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    el.style.transitionDuration = '0.2s'
    el.style.transitionDelay = '0s'
    el.style.animationDuration = '0s'
    el.style.animationDelay = '0s'
    const done = vi.fn()
    const props = resolveTransitionProps({})

    if (typeof props.onBeforeEnter === 'function') props.onBeforeEnter(el)
    if (typeof props.onEnter === 'function') props.onEnter(el, done)
    vi.advanceTimersByTime(32)
    expect(done).not.toHaveBeenCalled()
    expect(el.classList.contains('v-enter-active')).toBe(true)
    vi.advanceTimersByTime(201)
    expect(done).toHaveBeenCalledTimes(1)
    expect(el.classList.contains('v-enter-active')).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it('keeps a delayed CSS leave active until its fallback timeout', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    el.style.animationDuration = '0.2s'
    el.style.animationDelay = '0.3s'
    el.style.transitionDuration = '0s'
    el.style.transitionDelay = '0s'
    const done = vi.fn()
    const props = resolveTransitionProps({})

    expect(typeof props.onLeave).toBe('function')
    if (typeof props.onLeave === 'function') props.onLeave(el, done)
    vi.advanceTimersByTime(32 + 201)
    expect(done).not.toHaveBeenCalled()
    expect(el.classList.contains('v-leave-active')).toBe(true)
    vi.advanceTimersByTime(300)
    expect(done).toHaveBeenCalledTimes(1)
    expect(el.classList.contains('v-leave-active')).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it('keeps an animation leave active until its computed duration elapses', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    el.style.animationDuration = '1s'
    el.style.animationDelay = '0s'
    el.style.transitionDuration = '0s'
    el.style.transitionDelay = '0s'
    const done = vi.fn()
    const props = resolveTransitionProps({})

    expect(typeof props.onLeave).toBe('function')
    if (typeof props.onLeave === 'function') props.onLeave(el, done)
    vi.advanceTimersByTime(32 + 500)
    expect(done).not.toHaveBeenCalled()
    expect(el.classList.contains('v-leave-active')).toBe(true)
    vi.advanceTimersByTime(501)
    expect(done).toHaveBeenCalledTimes(1)
    expect(el.classList.contains('v-leave-active')).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it('runs every merged before-enter hook in order', () => {
  const calls: string[] = []
  const el = document.createElement('div')
  const props = resolveTransitionProps({
    onBeforeEnter: [
      element => {
        expect(element).toBe(el)
        calls.push('first')
      },
      element => {
        expect(element).toBe(el)
        calls.push('second')
      },
    ],
  })

  expect(typeof props.onBeforeEnter).toBe('function')
  if (typeof props.onBeforeEnter === 'function') {
    props.onBeforeEnter(el)
  }
  expect(calls).toEqual(['first', 'second'])
})

it('uses the separate leave duration to finish a leave transition', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    const done = vi.fn()
    const props = resolveTransitionProps({ duration: { enter: 50, leave: 200 } })

    expect(typeof props.onLeave).toBe('function')
    if (typeof props.onLeave === 'function') {
      props.onLeave(el, done)
    }
    vi.advanceTimersByTime(32)
    vi.advanceTimersByTime(50)
    expect(done).not.toHaveBeenCalled()
    expect(el.classList.contains('v-leave-active')).toBe(true)
    vi.advanceTimersByTime(150)
    expect(done).toHaveBeenCalledTimes(1)
    expect(el.classList.contains('v-leave-active')).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it('finishes an enter transition at its own separate duration', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    const done = vi.fn()
    const props = resolveTransitionProps({ duration: { enter: 200, leave: 50 } })

    expect(typeof props.onBeforeEnter).toBe('function')
    if (typeof props.onBeforeEnter === 'function') props.onBeforeEnter(el)
    expect(typeof props.onEnter).toBe('function')
    if (typeof props.onEnter === 'function') props.onEnter(el, done)
    vi.advanceTimersByTime(32 + 50)
    expect(done).not.toHaveBeenCalled()
    expect(el.classList.contains('v-enter-active')).toBe(true)
    vi.advanceTimersByTime(150)
    expect(done).toHaveBeenCalledTimes(1)
    expect(el.classList.contains('v-enter-active')).toBe(false)
  } finally {
    vi.useRealTimers()
  }
})

it('switches from the leave-from class to the leave-to class', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    const props = resolveTransitionProps({
      leaveFromClass: 'exit-start',
      leaveToClass: 'exit-end',
      onLeave: (_el, _done) => {},
    })

    expect(typeof props.onLeave).toBe('function')
    if (typeof props.onLeave === 'function') props.onLeave(el, vi.fn())
    expect(el.classList.contains('exit-start')).toBe(true)
    expect(el.classList.contains('exit-end')).toBe(false)
    vi.advanceTimersByTime(32)
    expect(el.classList.contains('exit-start')).toBe(false)
    expect(el.classList.contains('exit-end')).toBe(true)
  } finally {
    vi.useRealTimers()
  }
})

it('waits for the callback of one merged enter hook', () => {
  vi.useFakeTimers()
  try {
    const el = document.createElement('div')
    const done = vi.fn()
    let complete: (() => void) | undefined
    const props = resolveTransitionProps({
      onEnter: [
        () => {},
        (_element, callback) => {
          complete = callback
        },
      ],
    })

    expect(typeof props.onEnter).toBe('function')
    if (typeof props.onEnter === 'function') {
      props.onEnter(el, done)
    }
    vi.advanceTimersByTime(100)
    expect(done).not.toHaveBeenCalled()
    expect(complete).toBeDefined()
    complete?.()
    expect(done).toHaveBeenCalledTimes(1)
  } finally {
    vi.useRealTimers()
  }
})
