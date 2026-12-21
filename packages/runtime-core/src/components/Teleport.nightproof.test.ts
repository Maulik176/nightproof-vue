// @vitest-environment jsdom
import { expect, it, vi } from 'vitest'
import { Teleport, h, render } from '@vue/runtime-dom'

it('creates teleported content in the MathML target namespace', () => {
  const container = document.createElement('div')
  const mathml = 'http://www.w3.org/1998/Math/MathML'
  const target = document.createElementNS(mathml, 'math')

  // Make jsdom's MathML element recognizable where MathMLElement is absent.
  if (typeof MathMLElement !== 'function' || !(target instanceof MathMLElement)) {
    vi.stubGlobal('MathMLElement', target.constructor)
  }
  try {
    render(h(Teleport, { to: target }, [h('mi', 'x')]), container)

    expect(target.querySelector('mi')?.namespaceURI).toBe(mathml)
    expect(target.querySelector('mi')?.textContent).toBe('x')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('renders a teleport with an empty disabled attribute inline', () => {
  const container = document.createElement('div')
  const target = document.createElement('div')

  render(
    h(Teleport, { to: target, disabled: '' as any }, [h('span', 'inline')]),
    container,
  )

  expect(container.querySelector('span')?.textContent).toBe('inline')
  expect(target.querySelector('span')).toBeNull()
})

it('resolves a later target when defer is an empty attribute', () => {
  const container = document.createElement('div')
  document.body.appendChild(container)

  try {
    render(
      h('div', [
        h(Teleport, { to: '#nightproof-late-target', defer: '' as any }, [
          h('span', 'deferred content'),
        ]),
        h('div', { id: 'nightproof-late-target' }),
      ]),
      container,
    )

    expect(container.querySelector('#nightproof-late-target span')?.textContent).toBe(
      'deferred content',
    )
  } finally {
    render(null, container)
    container.remove()
  }
})
