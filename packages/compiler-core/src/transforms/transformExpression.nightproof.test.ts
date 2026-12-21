import { expect, it, vi } from 'vitest'
import { baseCompile } from '../compile'
import { createRoot, createSimpleExpression } from '../ast'
import { createTransformContext } from '../transform'
import { processExpression } from './transformExpression'
import { BindingTypes, type BindingMetadata } from '../options'

it('uses the original prop name for aliased props in non-inline compilation', () => {
  const bindingMetadata: BindingMetadata = {}
  bindingMetadata.localName = BindingTypes.PROPS_ALIASED
  bindingMetadata.__propsAliases = { localName: 'originalName' }

  const { code } = baseCompile('{{ localName }}', {
    prefixIdentifiers: true,
    bindingMetadata,
  })

  expect(code).toContain("$props['originalName']")
  expect(code).not.toContain("$props['localName']")
})

it('keeps compatibility filter helpers local while prefixing their arguments', () => {
  vi.stubGlobal('__COMPAT__', true)
  try {
    const { code } = baseCompile('{{ message | capitalize }}', {
      prefixIdentifiers: true,
      compatConfig: { MODE: 2 },
      onWarn: () => {},
    })

    expect(code).toContain('_filter_capitalize(_ctx.message)')
    expect(code).not.toContain('_ctx._filter_capitalize')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('keeps require unprefixed in compound template expressions', () => {
  const { code } = baseCompile('{{ require(moduleName) }}', {
    prefixIdentifiers: true,
  })

  expect(code).toContain('require(_ctx.moduleName)')
  expect(code).not.toContain('_ctx.require')
})

it('prefixes a keyed v-for memo key only once', () => {
  const { code } = baseCompile(
    '<div v-for="item in items" :key="id" v-memo="[item]">{{ item }}</div>',
    { prefixIdentifiers: true },
  )

  expect(code).toContain('_cached.key === (_ctx.id)')
  expect(code).toContain('key: _ctx.id')
  expect(code).not.toContain('_ctx._ctx.id')
})

it('accepts value expressions that are not parameters in browser development', () => {
  vi.stubGlobal('__BROWSER__', true)
  vi.stubGlobal('__DEV__', true)
  try {
    const onError = vi.fn()
    const context = createTransformContext(createRoot([]), { onError })
    const expression = createSimpleExpression('foo + bar', false)

    expect(processExpression(expression, context)).toBe(expression)
    expect(onError).not.toHaveBeenCalled()
  } finally {
    vi.unstubAllGlobals()
  }
})
