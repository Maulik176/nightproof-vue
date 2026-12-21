import { describe, expect, it } from 'vitest'
import { CREATE_STATIC, ElementTypes, Namespaces, NodeTypes } from '@vue/compiler-core'
import { stringifyStatic } from './stringifyStatic'

describe('stringifyStatic cache indices', () => {
  it('stringifies a chunk of elements with aria attributes', () => {
    const caches = Array.from({ length: 5 }, (_, index) => ({
      type: NodeTypes.JS_CACHE_EXPRESSION,
      index,
      value: {} as any,
    }))
    const children = caches.map(cache => ({
      type: NodeTypes.ELEMENT,
      tagType: ElementTypes.ELEMENT,
      ns: Namespaces.HTML,
      tag: 'div',
      props: [{ type: NodeTypes.ATTRIBUTE, name: 'aria-label', value: { content: 'hello' } }],
      children: [],
      codegenNode: cache,
    }))
    const context = {
      scopes: { vSlot: 0 },
      cached: caches,
      helper: (symbol: symbol) => symbol,
    }

    stringifyStatic(children as any, context as any, { type: NodeTypes.ROOT } as any)

    expect(children).toHaveLength(1)
    expect(caches[0].value.callee).toBe(CREATE_STATIC)
    expect(caches[0].value.arguments).toEqual([
      JSON.stringify('<div aria-label="hello"></div>'.repeat(5)),
      '5',
    ])
  })

  it('preserves comments within stringified static elements', () => {
    const caches = Array.from({ length: 5 }, (_, index) => ({
      type: NodeTypes.JS_CACHE_EXPRESSION,
      index,
      value: {} as any,
    }))
    const children = caches.map(cache => ({
      type: NodeTypes.ELEMENT,
      tagType: ElementTypes.ELEMENT,
      ns: Namespaces.HTML,
      tag: 'div',
      props: [{ type: NodeTypes.ATTRIBUTE, name: 'class', value: undefined }],
      children: [{ type: NodeTypes.COMMENT, content: 'keep me' }],
      codegenNode: cache,
    }))
    const context = {
      scopes: { vSlot: 0 },
      cached: caches,
      helper: (symbol: symbol) => symbol,
    }

    stringifyStatic(children as any, context as any, { type: NodeTypes.ROOT } as any)

    expect(caches[0].value.callee).toBe(CREATE_STATIC)
    expect(caches[0].value.arguments).toEqual([
      JSON.stringify('<div class><!--keep me--></div>'.repeat(5)),
      '5',
    ])
  })

  it('preserves the case and escapes constant interpolations in static content', () => {
    const caches = Array.from({ length: 5 }, (_, index) => ({
      type: NodeTypes.JS_CACHE_EXPRESSION,
      index,
      value: {} as any,
    }))
    const children = caches.map(cache => ({
      type: NodeTypes.ELEMENT,
      tagType: ElementTypes.ELEMENT,
      ns: Namespaces.HTML,
      tag: 'div',
      props: [{ type: NodeTypes.ATTRIBUTE, name: 'class', value: undefined }],
      children: [{
        type: NodeTypes.INTERPOLATION,
        content: { type: NodeTypes.SIMPLE_EXPRESSION, content: "'Hello & world'" },
      }],
      codegenNode: cache,
    }))
    const context = {
      scopes: { vSlot: 0 },
      cached: caches,
      helper: (symbol: symbol) => symbol,
    }

    stringifyStatic(children as any, context as any, { type: NodeTypes.ROOT } as any)

    expect(caches[0].value.callee).toBe(CREATE_STATIC)
    expect(caches[0].value.arguments).toEqual([
      JSON.stringify('<div class>Hello &amp; world</div>'.repeat(5)),
      '5',
    ])
  })

  it('preserves escaped text call content inside stringified elements', () => {
    const caches = Array.from({ length: 5 }, (_, index) => ({
      type: NodeTypes.JS_CACHE_EXPRESSION,
      index,
      value: {} as any,
    }))
    const children = caches.map(cache => ({
      type: NodeTypes.ELEMENT,
      tagType: ElementTypes.ELEMENT,
      ns: Namespaces.HTML,
      tag: 'div',
      props: [{ type: NodeTypes.ATTRIBUTE, name: 'class', value: undefined }],
      children: [{
        type: NodeTypes.TEXT_CALL,
        content: { type: NodeTypes.TEXT, content: 'hello & goodbye' },
      }],
      codegenNode: cache,
    }))
    const context = {
      scopes: { vSlot: 0 },
      cached: caches,
      helper: (symbol: symbol) => symbol,
    }

    stringifyStatic(children as any, context as any, { type: NodeTypes.ROOT } as any)

    expect(caches[0].value.callee).toBe(CREATE_STATIC)
    expect(caches[0].value.arguments).toEqual([
      JSON.stringify('<div class>hello &amp; goodbye</div>'.repeat(5)),
      '5',
    ])
  })

  it('includes the scope ID on stringified static elements and descendants', () => {
    const caches = Array.from({ length: 5 }, (_, index) => ({
      type: NodeTypes.JS_CACHE_EXPRESSION,
      index,
      value: {} as any,
    }))
    const children = caches.map(cache => ({
      type: NodeTypes.ELEMENT,
      tagType: ElementTypes.ELEMENT,
      ns: Namespaces.HTML,
      tag: 'div',
      props: [{ type: NodeTypes.ATTRIBUTE, name: 'class', value: undefined }],
      children: [{
        type: NodeTypes.ELEMENT,
        tagType: ElementTypes.ELEMENT,
        ns: Namespaces.HTML,
        tag: 'span',
        props: [],
        children: [],
      }],
      codegenNode: cache,
    }))
    const context = {
      scopes: { vSlot: 0 },
      scopeId: 'data-v-test',
      cached: caches,
      helper: (symbol: symbol) => symbol,
    }

    stringifyStatic(children as any, context as any, { type: NodeTypes.ROOT } as any)

    expect(caches[0].value.callee).toBe(CREATE_STATIC)
    expect(caches[0].value.arguments).toEqual([
      JSON.stringify('<div class data-v-test><span data-v-test></span></div>'.repeat(5)),
      '5',
    ])
  })

  it('keeps the cache slot of a node following a merged static chunk', () => {
    const caches = Array.from({ length: 6 }, (_, index) => ({
      type: NodeTypes.JS_CACHE_EXPRESSION,
      index,
      value: {},
    }))
    const children = caches.map((cache, index) => ({
      type: NodeTypes.ELEMENT,
      tagType: ElementTypes.ELEMENT,
      ns: Namespaces.HTML,
      tag: index === 5 ? 'tr' : 'div',
      props: [{ type: NodeTypes.ATTRIBUTE, name: 'class', value: undefined }],
      children: [],
      codegenNode: cache,
    }))
    const context = {
      scopes: { vSlot: 0 },
      cached: caches,
      helper: (symbol: symbol) => symbol,
    }

    stringifyStatic(children as any, context as any, { type: NodeTypes.ROOT } as any)

    expect(children).toHaveLength(2)
    expect(children[1].codegenNode.index).toBe(1)
  })
})
