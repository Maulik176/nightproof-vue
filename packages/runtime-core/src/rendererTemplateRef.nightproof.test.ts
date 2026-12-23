import { describe, expect, it } from 'vitest'
import { setRef } from './rendererTemplateRef'
import { ref } from '@vue/reactivity'
import { flushPostFlushCbs } from './scheduler'

describe('setRef nightproof', () => {
  it('clears the old ref at the matching index when array refs change', () => {
    const owner: any = { refs: { a: 'A', b: 'B' }, setupState: {} }
    const vnode: any = { type: 'div', shapeFlag: 1, el: {} }
    const oldRaw: any = [
      { i: owner, r: 'a' },
      { i: owner, r: 'b' },
    ]
    const newRaw: any = [
      { i: owner, r: 'c' },
      { i: owner, r: 'd' },
    ]
    setRef(newRaw, oldRaw, null, vnode)
    expect(owner.refs.a).toBeNull()
    expect(owner.refs.b).toBeNull()
  })

  it('nulls the string ref when an async wrapper vnode is unmounted', () => {
    const owner: any = { refs: { box: 'stale' }, setupState: {} }
    const vnode: any = {
      type: { __asyncLoader: () => Promise.resolve({}) },
      shapeFlag: 0,
      el: {},
    }
    setRef({ i: owner, r: 'box' } as any, null, null, vnode, true)
    expect(owner.refs.box).toBeNull()
  })

  it('forwards a function ref to the inner component of a kept-alive resolved async wrapper', () => {
    const innerProxy = { name: 'inner-instance' }
    const inner: any = {
      type: {},
      shapeFlag: 4,
      component: { exposed: null, proxy: innerProxy },
    }
    const vnode: any = {
      type: { __asyncLoader: () => Promise.resolve({}), __asyncResolved: {} },
      shapeFlag: 512,
      component: { subTree: inner },
    }
    const received: unknown[] = []
    const owner: any = { refs: {}, setupState: {} }
    const fn = (v: unknown) => {
      received.push(v)
    }
    setRef({ i: owner, r: fn } as any, null, null, vnode)
    expect(received).toHaveLength(1)
    expect(received[0]).toBe(innerProxy)
  })

  it('stores the first mounted element in a new v-for string ref array', () => {
    const el = {}
    const owner: any = { refs: {}, setupState: {} }
    const vnode: any = { type: 'li', shapeFlag: 1, el }
    setRef({ i: owner, r: 'items', f: true } as any, null, null, vnode)
    flushPostFlushCbs()
    expect(owner.refs.items).toHaveLength(1)
    expect(owner.refs.items[0]).toBe(el)
  })

  it('assigns the new v-for element array to a matching setup state key', () => {
    const el = {}
    const owner: any = { refs: {}, setupState: { rows: ref(null) } }
    const vnode: any = { type: 'li', shapeFlag: 1, el }
    setRef({ i: owner, r: 'rows', f: true } as any, null, null, vnode)
    flushPostFlushCbs()
    expect(owner.setupState.rows).toHaveLength(1)
    expect(owner.setupState.rows[0]).toBe(el)
  })

  it('keeps remaining v-for refs when one element is unmounted', () => {
    const first = {}
    const second = {}
    const third = {}
    const owner: any = { refs: { items: [first, second, third] }, setupState: {} }
    const vnode: any = { type: 'li', shapeFlag: 1, el: second }
    setRef({ i: owner, r: 'items', f: true } as any, null, null, vnode, true)
    expect(owner.refs.items).toHaveLength(2)
    expect(owner.refs.items[0]).toBe(first)
    expect(owner.refs.items[1]).toBe(third)
  })
})
