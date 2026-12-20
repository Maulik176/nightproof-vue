import { expect, it } from 'vitest'
import { ConstantTypes, NodeTypes, createCallExpression, createSimpleExpression } from '../ast'
import { NORMALIZE_CLASS } from '../runtimeHelpers'
import { baseCompile } from '../compile'
import { getConstantType } from './cacheStatic'

it('classifies a generated dynamic property key as non-constant', () => {
  let result: ConstantTypes | undefined
  baseCompile('<div><span title="value" /></div>', {
    nodeTransforms: [
      (node, context) => {
        if (node.type !== NodeTypes.ELEMENT || node.tag !== 'div') return
        return () => {
          const child = node.children[0]
          if (child.type !== NodeTypes.ELEMENT || child.codegenNode?.type !== NodeTypes.VNODE_CALL) {
            throw new Error('Expected a child vnode call')
          }
          const props = child.codegenNode.props
          if (!props || typeof props === 'string' || props.type !== NodeTypes.JS_OBJECT_EXPRESSION) {
            throw new Error('Expected generated object props')
          }
          props.properties[0].key = createSimpleExpression('attributeName', false)
          result = getConstantType(child, context)
        }
      },
    ],
  })
  expect(result).toBe(ConstantTypes.NOT_CONSTANT)
})

it('does not classify normalized dynamic class props as constant', () => {
  let result: ConstantTypes | undefined
  baseCompile('<div><span title="value" /></div>', {
    nodeTransforms: [
      (node, context) => {
        if (node.type !== NodeTypes.ELEMENT || node.tag !== 'div') return
        return () => {
          const child = node.children[0]
          if (child.type !== NodeTypes.ELEMENT || child.codegenNode?.type !== NodeTypes.VNODE_CALL) {
            throw new Error('Expected a child vnode call')
          }
          const props = child.codegenNode.props
          if (!props || typeof props === 'string' || props.type !== NodeTypes.JS_OBJECT_EXPRESSION) {
            throw new Error('Expected generated object props')
          }
          props.properties[0].value = createCallExpression(NORMALIZE_CLASS, [
            createSimpleExpression('dynamicClass', false),
          ])
          result = getConstantType(child, context)
        }
      },
    ],
  })
  expect(result).toBe(ConstantTypes.NOT_CONSTANT)
})

it('keeps a static svg conditional child as an uncached block', () => {
  const { ast } = baseCompile('<svg v-if="show"><circle /></svg>', {
    hoistStatic: true,
  })
  const conditional = ast.children[0]
  expect(conditional.type).toBe(NodeTypes.IF)
  if (conditional.type !== NodeTypes.IF) throw new Error('Expected a v-if node')
  const child = conditional.branches[0].children[0]
  expect(child.type).toBe(NodeTypes.ELEMENT)
  if (child.type !== NodeTypes.ELEMENT) throw new Error('Expected an element')
  expect(child.codegenNode?.type).toBe(NodeTypes.VNODE_CALL)
  if (child.codegenNode?.type !== NodeTypes.VNODE_CALL) {
    throw new Error('Expected an uncached vnode call')
  }
  expect(child.codegenNode.isBlock).toBe(true)
})

it('does not cache a loop child whose binding references the loop scope', () => {
  const { ast } = baseCompile(
    '<div v-for="item in items"><span :title="item" /><i /></div>',
    {
      hoistStatic: true,
      directiveTransforms: { bind: () => ({ props: [] }) },
    },
  )
  const loop = ast.children[0]
  expect(loop.type).toBe(NodeTypes.FOR)
  if (loop.type !== NodeTypes.FOR) throw new Error('Expected a v-for node')
  const parent = loop.children[0]
  expect(parent.type).toBe(NodeTypes.ELEMENT)
  if (parent.type !== NodeTypes.ELEMENT) throw new Error('Expected an element')
  const child = parent.children[0]
  expect(child.type).toBe(NodeTypes.ELEMENT)
  if (child.type !== NodeTypes.ELEMENT) throw new Error('Expected an element')
  expect(child.codegenNode?.type).toBe(NodeTypes.VNODE_CALL)
  expect(parent.codegenNode?.type).toBe(NodeTypes.VNODE_CALL)
  if (parent.codegenNode?.type !== NodeTypes.VNODE_CALL) {
    throw new Error('Expected a vnode call')
  }
  expect(Array.isArray(parent.codegenNode.children)).toBe(true)
})

it('keeps a static svg loop child as an uncached block', () => {
  const { ast } = baseCompile('<svg v-for="item in items"><circle /></svg>', {
    hoistStatic: true,
  })
  const loop = ast.children[0]
  expect(loop.type).toBe(NodeTypes.FOR)
  if (loop.type !== NodeTypes.FOR) throw new Error('Expected a v-for node')
  const child = loop.children[0]
  expect(child.type).toBe(NodeTypes.ELEMENT)
  if (child.type !== NodeTypes.ELEMENT) throw new Error('Expected an element')
  expect(child.codegenNode?.type).toBe(NodeTypes.VNODE_CALL)
  if (child.codegenNode?.type !== NodeTypes.VNODE_CALL) {
    throw new Error('Expected an uncached vnode call')
  }
  expect(child.codegenNode.isBlock).toBe(true)
})
