import { expect, it } from 'vitest'
import { compileScript, compileStyle, parse } from './index'

it('updates a setup let named v through its returned setter', () => {
  const { descriptor } = parse(`<script setup>let v = 1</script>`, {
    filename: 'Component.vue',
  })
  const script = compileScript(descriptor, { id: 'test' })
  const component = new Function(script.content.replace('export default', 'return'))()
  const state = component.setup({}, { expose() {} })

  expect(state.v).toBe(1)
  state.v = 2
  expect(state.v).toBe(2)
})

it('uses the unprefixed scope id for CSS variables when given a prefixed id', () => {
  const filename = 'Component.vue'
  const source = `<script setup>const color = 'red'</script>
<style scoped>.example { color: v-bind(color); }</style>`
  const { descriptor } = parse(source, { filename })
  const script = compileScript(descriptor, { id: 'data-v-example' })
  const style = compileStyle({
    source: descriptor.styles[0].content,
    filename,
    id: 'data-v-example',
    scoped: true,
  })

  expect(style.errors).toEqual([])
  expect(style.code).toContain('var(--example-color)')
  expect(script.content).toContain('"example-color"')
})

it('preserves a normal script render when inlining without a template', () => {
  const source = `<script>export default { render() { return 'manual' } }</script>
<script setup>const message = 'hello'</script>`
  const { descriptor } = parse(source)
  const script = compileScript(descriptor, { id: 'test', inlineTemplate: true })

  expect(script.content).toContain("render() { return 'manual' }")
  expect(script.content).toContain('return { message }')
  expect(script.content).not.toContain('return () => {}')
})

it('passes scoped styles to the inlined SSR template compiler', () => {
  const source = `<template><slot /></template>
<script setup>const message = 'hello'</script>
<style scoped>.example { color: red }</style>`
  const { descriptor } = parse(source)
  const script = compileScript(descriptor, {
    id: 'example',
    inlineTemplate: true,
    templateOptions: { ssr: true },
  })

  expect(script.content).toContain('data-v-example')
})
