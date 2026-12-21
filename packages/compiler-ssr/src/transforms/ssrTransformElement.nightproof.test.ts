import { expect, it, vi } from 'vitest'
import {
  ErrorCodes,
  baseParse,
  createObjectProperty,
  createSimpleExpression,
  transform,
} from '@vue/compiler-dom'
import { SSRErrorCodes } from '../errors'
import { ssrTransformElement } from './ssrTransformElement'
import { compile } from '../index'

it('reports an unsafe bound attribute name as an SSR attribute error', () => {
  const onError = vi.fn()
  const ast = baseParse('<div :title="value"></div>')
  transform(ast, {
    onError,
    nodeTransforms: [ssrTransformElement],
    directiveTransforms: {
      bind: () => ({
        props: [
          createObjectProperty(
            createSimpleExpression('bad name', true),
            createSimpleExpression('value', true),
          ),
        ],
      }),
    },
  })

  expect(onError.mock.calls.map(([error]) => error.code)).toContain(
    SSRErrorCodes.X_SSR_UNSAFE_ATTR_NAME,
  )
})

it('reports a misplaced v-slot on a plain element', () => {
  const onError = vi.fn()
  compile('<div v-slot></div>', { onError })

  expect(onError).toHaveBeenCalled()
  for (const [error] of onError.mock.calls) {
    expect(error.code).toBe(ErrorCodes.X_V_SLOT_MISPLACED)
  }
})
