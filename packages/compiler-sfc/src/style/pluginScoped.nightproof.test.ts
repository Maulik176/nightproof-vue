import { expect, it } from 'vitest'
import postcss from 'postcss'
import scopedPlugin from './pluginScoped'

it('does not scope deep selectors inside an anchored functional pseudo', () => {
  const css = '.parent:is(:deep(.child)) { color: red }'
  const result = postcss([scopedPlugin('data-v-test')]).process(css, {
    from: undefined,
  }).css

  expect(result).toBe('.parent[data-v-test]:is( .child) { color: red }')
})

it('preserves deep descendants nested inside multiple functional pseudos', () => {
  const css = '.parent:is(:not(:deep(.child))) { color: red }'
  const result = postcss([scopedPlugin('data-v-test')]).process(css, {
    from: undefined,
  }).css

  expect(result).toBe('.parent[data-v-test]:is(:not( .child)) { color: red }')
})

it('keeps keyframes distinct for scope IDs with the same prefix', () => {
  const css = '.box { animation: fade 1s; animation-name: fade } @keyframes fade { to { opacity: 0 } }'
  const first = postcss([scopedPlugin('data-v-abcd1234')]).process(css, {
    from: undefined,
  }).css
  const second = postcss([scopedPlugin('data-v-abcd5678')]).process(css, {
    from: undefined,
  }).css

  expect(first).toContain('animation: fade-abcd1234 1s')
  expect(first).toContain('animation-name: fade-abcd1234')
  expect(first).toContain('@keyframes fade-abcd1234')
  expect(second).toContain('animation: fade-abcd5678 1s')
  expect(second).toContain('animation-name: fade-abcd5678')
  expect(second).toContain('@keyframes fade-abcd5678')
})
