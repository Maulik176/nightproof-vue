import { expect, it, vi } from 'vitest'
import { baseCompile } from '../compile'
import { ErrorCodes } from '../errors'
import { buildDirectiveArgs } from './transformElement'

it('uses undefined for a custom directive argument without a value', () => {
  const arg = { content: 'foo' }
  const directive = {
    name: 'custom',
    arg,
    modifiers: [],
    loc: {},
  } as unknown as Parameters<typeof buildDirectiveArgs>[0]
  const context = {
    helper: vi.fn(),
    directives: new Set<string>(),
  } as unknown as Parameters<typeof buildDirectiveArgs>[1]

  const result = buildDirectiveArgs(directive, context)

  expect(result.elements[1]).toBe('void 0')
  expect(result.elements[2]).toBe(arg)
})

it('marks a kebab-case recursive component as a self reference', () => {
  const { ast } = baseCompile('<my-widget />', {
    filename: 'MyWidget.vue',
    isNativeTag: () => false,
  })

  expect(ast.components).toContain('my-widget__self')
})

it('reports an error when KeepAlive has exactly two children', () => {
  const onError = vi.fn()

  baseCompile('<KeepAlive><Foo /><Bar /></KeepAlive>', { onError })

  expect(onError).toHaveBeenCalledTimes(1)
  expect(onError.mock.calls[0][0].code).toBe(
    ErrorCodes.X_KEEP_ALIVE_INVALID_CHILDREN,
  )
})
