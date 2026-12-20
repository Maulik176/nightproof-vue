import { expect, it, vi } from 'vitest'
import { defineCustomElement, defineSSRCustomElement, h, nextTick, ref } from '.'

it('hydrates and updates existing declarative shadow content in an SSR custom element', async () => {
  const element = document.createElement('nightproof-ssr-hydration')
  const shadow = element.attachShadow({ mode: 'open' })
  shadow.innerHTML = '<button>0</button>'
  const button = shadow.querySelector('button')!
  document.body.appendChild(element)

  const warning = vi.spyOn(console, 'warn').mockImplementation(() => {})
  try {
    customElements.define(
      'nightproof-ssr-hydration',
      defineSSRCustomElement({
        setup() {
          const count = ref(0)
          return () => h('button', { onClick: () => count.value++ }, count.value)
        },
      }),
    )

    expect(element.shadowRoot).toBe(shadow)
    expect(shadow.querySelector('button')).toBe(button)
    button.click()
    await nextTick()
    expect(button.textContent).toBe('1')
    expect(warning).not.toHaveBeenCalled()
  } finally {
    warning.mockRestore()
    element.remove()
  }
})

it('marks light DOM slot content and descendants for scoped slotted selectors', () => {
  customElements.define(
    'nightproof-scoped-slot',
    defineCustomElement({
      shadowRoot: false,
      __scopeId: 'data-v-nightproof',
      render: () => h('section', [h('slot')]),
    }),
  )
  const element = document.createElement('nightproof-scoped-slot')
  const content = document.createElement('div')
  const child = document.createElement('span')
  content.appendChild(child)
  element.appendChild(content)
  document.body.appendChild(element)
  try {
    expect(element.shadowRoot).toBeNull()
    expect(element.querySelector('section > div')).toBe(content)
    expect(content.matches('[data-v-nightproof-s]')).toBe(true)
    expect(child.matches('[data-v-nightproof-s]')).toBe(true)
  } finally {
    element.remove()
  }
})

it('marks deeply nested elements in a named light DOM slot', () => {
  customElements.define(
    'nightproof-named-deep-slot',
    defineCustomElement({
      shadowRoot: false,
      __scopeId: 'data-v-deep-slot',
      render: () => h('section', [h('slot', { name: 'details' })]),
    }),
  )
  const element = document.createElement('nightproof-named-deep-slot')
  const content = document.createElement('div')
  content.setAttribute('slot', 'details')
  content.innerHTML = '<span><strong>nested</strong></span>'
  const nested = content.querySelector('strong')!
  element.appendChild(content)
  document.body.appendChild(element)
  try {
    expect(element.querySelector('section > div')).toBe(content)
    expect(content.hasAttribute('data-v-deep-slot-s')).toBe(true)
    expect(nested.hasAttribute('data-v-deep-slot-s')).toBe(true)
  } finally {
    element.remove()
  }
})

it('preserves the mounted component when its custom element key changes', async () => {
  let mounts = 0
  customElements.define(
    'nightproof-changing-key',
    defineCustomElement({
      setup() {
        mounts++
        return () => h('span', 'content')
      },
    }),
  )
  const element = document.createElement('nightproof-changing-key')
  document.body.appendChild(element)
  try {
    const span = element.shadowRoot!.querySelector('span')
    element.setAttribute('key', 'changed')
    await nextTick()
    expect(mounts).toBe(1)
    expect(element.shadowRoot!.querySelector('span')).toBe(span)
  } finally {
    element.remove()
  }
})
