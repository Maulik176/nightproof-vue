import { expect, test } from 'vitest'
import { SourceMapConsumer, type RawSourceMap } from 'source-map-js'
import { baseCompile as compile, generate } from './index'

test('module asset imports preserve uppercase path characters', () => {
  const { ast } = compile('<div />', { mode: 'module' })
  ast.imports.push({ exp: 'asset', path: './Images/MyLogo.PNG' })

  expect(generate(ast, { mode: 'module' }).code).toContain(
    "import asset from './Images/MyLogo.PNG'",
  )
})

test('source map locates an interpolation after generated newlines', () => {
  const source = '{{ message }}'
  const { code, map } = compile(source, {
    sourceMap: true,
    prefixIdentifiers: true,
    filename: 'foo.vue',
  })
  const consumer = new SourceMapConsumer(map as RawSourceMap)
  const offset = code.indexOf('_ctx.message')
  expect(offset).toBeGreaterThan(-1)
  const before = code.slice(0, offset)

  expect(
    consumer.generatedPositionFor({ source: 'foo.vue', line: 1, column: 3 }),
  ).toMatchObject({
    line: before.split('\n').length,
    column: offset - before.lastIndexOf('\n') - 1,
  })
})
