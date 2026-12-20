// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { createApp, h, nextTick, ref, TransitionGroup, vShow, withDirectives } from '@vue/runtime-dom'

it('does not animate nested items for their enclosing group movement', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.nested-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const reversed = ref(false)
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const item = this.closest('li')
    const left = item ? Array.from(item.parentElement!.children).indexOf(item) * 100 : 0
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'ul', name: 'nested' }, () =>
        (reversed.value ? ['second', 'first'] : ['first', 'second']).map(item =>
          h('li', { key: item }, [
            h(TransitionGroup, { tag: 'div', name: 'nested' }, () => [
              h('span', { key: 'child' }, `${item}-${reversed.value}`),
            ]),
          ]),
        ),
      ),
  })

  try {
    app.mount(container)
    reversed.value = true
    await nextTick()
    expect(Array.from(container.querySelectorAll('li'), el => el.classList.contains('nested-move'))).toEqual([true, true])
    expect(Array.from(container.querySelectorAll('span'), el => el.classList.contains('nested-move'))).toEqual([false, false])
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('does not animate a previously v-show hidden item from its nonexistent position', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.shown-item-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const visible = ref(false)
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = this.style.display === 'none' ? 0 : Number(this.dataset.left || 0)
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'shown-item' }, () => [
        h('span', { key: 'moving', 'data-left': visible.value ? 100 : 0 }, 'moving'),
        withDirectives(h('span', { key: 'shown', 'data-left': 200 }, 'shown'), [
          [vShow, visible.value],
        ]),
      ]),
  })

  try {
    app.mount(container)
    visible.value = true
    await nextTick()
    const children = container.querySelectorAll('span')
    expect(children[1].style.display).not.toBe('none')
    expect(Array.from(children, child => child.classList.contains('shown-item-move'))).toEqual([
      true,
      false,
    ])
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('renders untagged transition group children directly in their parent', () => {
  const container = document.createElement('div')
  const app = createApp({
    render: () =>
      h('section', [
        h(TransitionGroup, null, () => [
          h('span', { key: 'first' }, 'first'),
          h('span', { key: 'second' }, 'second'),
        ]),
      ]),
  })

  app.mount(container)
  expect(container.querySelector('section')!.innerHTML).toBe(
    '<span>first</span><span>second</span>',
  )
  app.unmount()
})

it('preserves supplied order when keyed children are inserted and reordered', async () => {
  const container = document.createElement('div')
  const items = ref(['alpha', 'beta', 'gamma'])
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'ul', css: false }, () =>
        items.value.map(item => h('li', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    expect(Array.from(container.querySelectorAll('li'), el => el.textContent)).toEqual([
      'alpha',
      'beta',
      'gamma',
    ])
    items.value = ['gamma', 'delta', 'alpha']
    await nextTick()
    expect(Array.from(container.querySelectorAll('li'), el => el.textContent)).toEqual([
      'gamma',
      'delta',
      'alpha',
    ])
  } finally {
    app.unmount()
  }
})

it('runs enter and leave hooks for children with falsy keys', async () => {
  const container = document.createElement('div')
  const items = ref<(number | string)[]>([])
  const entered: string[] = []
  const left: string[] = []
  const app = createApp({
    render: () =>
      h(
        TransitionGroup,
        {
          tag: 'div',
          css: false,
          onEnter: (el: Element) => entered.push(el.textContent!),
          onLeave: (el: Element) => left.push(el.textContent!),
        },
        () => items.value.map(key => h('span', { key }, String(key))),
      ),
  })

  try {
    app.mount(container)
    items.value = [0, '']
    await nextTick()
    expect(entered).toEqual(['0', ''])
    items.value = []
    await nextTick()
    expect(left).toEqual(['0', ''])
    expect(container.querySelectorAll('span')).toHaveLength(0)
  } finally {
    app.unmount()
  }
})

it('inverts horizontal movement before playing reordered transitions', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.horizontal-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['first', 'second'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  let transforms: string[] = []
  const reflow = vi.spyOn(document.body, 'offsetHeight', 'get').mockImplementation(() => {
    transforms = Array.from(container.querySelectorAll('span'), el => el.style.transform)
    return 0
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'horizontal' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    items.value = ['second', 'first']
    await nextTick()
    expect(transforms).toEqual(['translate(100px,0px)', 'translate(-100px,0px)'])
  } finally {
    app.unmount()
    reflow.mockRestore()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('disables transition duration while positioning reordered children', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.instant-position-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['first', 'second'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  let positions: string[][] = []
  const reflow = vi.spyOn(document.body, 'offsetHeight', 'get').mockImplementation(() => {
    positions = Array.from(container.querySelectorAll('span'), el => [
      el.style.transform,
      el.style.transitionDuration,
    ])
    return 0
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'instant-position' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    items.value = ['second', 'first']
    await nextTick()
    expect(positions).toEqual([
      ['translate(100px,0px)', '0s'],
      ['translate(-100px,0px)', '0s'],
    ])
    expect(Array.from(container.querySelectorAll('span'), el => el.style.transitionDuration)).toEqual([
      '',
      '',
    ])
  } finally {
    app.unmount()
    reflow.mockRestore()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('applies the move class duration after reordering children', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.duration-check-move { transition-property: transform; transition-duration: 2s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['first', 'second'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'duration-check' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    items.value = ['second', 'first']
    await nextTick()
    const children = container.querySelectorAll('span')
    expect(Array.from(children, child => child.classList.contains('duration-check-move'))).toEqual([
      true,
      true,
    ])
    expect(Array.from(children, child => getComputedStyle(child).transitionDuration)).toEqual([
      '2s',
      '2s',
    ])
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('inverts vertical movement before playing reordered transitions', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.vertical-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['first', 'second'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const top = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left: 0, top, width: 100, height: 20 } as DOMRect
  })
  let transforms: string[] = []
  const reflow = vi.spyOn(document.body, 'offsetHeight', 'get').mockImplementation(() => {
    transforms = Array.from(container.querySelectorAll('span'), el => el.style.transform)
    return 0
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'vertical' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    items.value = ['second', 'first']
    await nextTick()
    expect(transforms).toEqual(['translate(0px,100px)', 'translate(0px,-100px)'])
  } finally {
    app.unmount()
    reflow.mockRestore()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('adds the move class only to vertically displaced children', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.vertical-only-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const displaced = ref(false)
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const top = this.getAttribute('data-position') === 'true' ? 100 : 0
    return { left: 0, top, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'vertical-only' }, () => [
        h('span', { key: 'moving', 'data-position': displaced.value }, 'moving'),
        h('span', { key: 'still' }, 'still'),
      ]),
  })

  try {
    app.mount(container)
    displaced.value = true
    await nextTick()
    const children = container.querySelectorAll('span')
    expect(Array.from(children, child => child.classList.contains('vertical-only-move'))).toEqual([
      true,
      false,
    ])
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('removes a moved item class when its transform transition ends', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.end-check-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['first', 'second'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'end-check' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    items.value = ['second', 'first']
    await nextTick()
    const moved = container.querySelector('span')!
    expect(moved.classList.contains('end-check-move')).toBe(true)
    const event = new Event('transitionend', { bubbles: true })
    Object.defineProperty(event, 'propertyName', { value: 'transform' })
    moved.dispatchEvent(event)
    expect(moved.classList.contains('end-check-move')).toBe(false)
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('keeps the move class through opacity and removes it after a prefixed transform ends', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.prefixed-end-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['first', 'second'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'prefixed-end' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    items.value = ['second', 'first']
    await nextTick()
    const moved = container.querySelector('span')!
    expect(moved.classList.contains('prefixed-end-move')).toBe(true)
    const opacity = new Event('transitionend', { bubbles: true })
    Object.defineProperty(opacity, 'propertyName', { value: 'opacity' })
    moved.dispatchEvent(opacity)
    expect(moved.classList.contains('prefixed-end-move')).toBe(true)
    const transform = new Event('transitionend', { bubbles: true })
    Object.defineProperty(transform, 'propertyName', { value: '-webkit-transform' })
    moved.dispatchEvent(transform)
    expect(moved.classList.contains('prefixed-end-move')).toBe(false)
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('animates reordered items when only the move class defines the transform transition', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.probe-only-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['one', 'two'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'probe-only' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    expect(getComputedStyle(container.querySelector('span')!).transitionProperty).not.toBe('transform')
    items.value = ['two', 'one']
    await nextTick()
    const children = container.querySelectorAll('span')
    expect(Array.from(children, child => child.textContent)).toEqual(['two', 'one'])
    expect(Array.from(children, child => child.classList.contains('probe-only-move'))).toEqual([
      true,
      true,
    ])
    expect(Array.from(children, child => getComputedStyle(child).transitionProperty)).toEqual([
      'transform',
      'transform',
    ])
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})

it('does not leave probe elements after repeated updates without move transitions', async () => {
  const container = document.createElement('div')
  document.body.appendChild(container)
  const label = ref('first')
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'ul', name: 'no-move-probe' }, () => [
        h('li', { key: 'item' }, label.value),
      ]),
  })

  try {
    app.mount(container)
    const item = container.querySelector('li')!
    for (const value of ['second', 'third']) {
      label.value = value
      await nextTick()
      const children = container.querySelectorAll('li')
      expect(children).toHaveLength(1)
      expect(children[0]).toBe(item)
      expect(children[0].textContent).toBe(value)
    }
  } finally {
    app.unmount()
    container.remove()
  }
})

it('uses a custom move class when keyed children reorder', async () => {
  const style = document.createElement('style')
  style.textContent =
    '.custom-move { transition-property: transform; transition-duration: 1s; transition-delay: 0s; }'
  document.head.appendChild(style)
  const container = document.createElement('div')
  document.body.appendChild(container)
  const items = ref(['first', 'second'])
  const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect')
  rect.mockImplementation(function (this: HTMLElement) {
    const left = Array.from(this.parentElement?.children || []).indexOf(this) * 100
    return { left, top: 0, width: 100, height: 20 } as DOMRect
  })
  const app = createApp({
    render: () =>
      h(TransitionGroup, { tag: 'div', name: 'list', moveClass: 'custom-move' }, () =>
        items.value.map(item => h('span', { key: item }, item)),
      ),
  })

  try {
    app.mount(container)
    items.value = ['second', 'first']
    await nextTick()
    const children = container.querySelectorAll('span')
    expect(Array.from(children, child => child.textContent)).toEqual([
      'second',
      'first',
    ])
    expect(Array.from(children, child => child.classList.contains('custom-move'))).toEqual([
      true,
      true,
    ])
  } finally {
    app.unmount()
    rect.mockRestore()
    container.remove()
    style.remove()
  }
})
