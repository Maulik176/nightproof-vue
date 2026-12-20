import { expect, it } from 'vitest'
import { NodeTypes, createInterpolation, createSimpleExpression, locStub } from './ast'
import { hasScopeRef, isStaticArgOf } from './utils'

it('matches static binding arguments with case-sensitive names', () => {
  const arg = createSimpleExpression('fooBar', true)

  expect(isStaticArgOf(arg, 'fooBar')).toBe(true)
  expect(isStaticArgOf(arg, 'foobar')).toBe(false)
})

it('detects a loop variable referenced in only one conditional branch', () => {
  expect(
    hasScopeRef(
      {
        type: NodeTypes.IF,
        loc: locStub,
        branches: [
          {
            type: NodeTypes.IF_BRANCH,
            loc: locStub,
            condition: createSimpleExpression('show'),
            children: [createInterpolation('item', locStub)],
          },
          {
            type: NodeTypes.IF_BRANCH,
            loc: locStub,
            condition: undefined,
            children: [createInterpolation('fallback', locStub)],
          },
        ],
      },
      { item: 1 },
    ),
  ).toBe(true)
})
