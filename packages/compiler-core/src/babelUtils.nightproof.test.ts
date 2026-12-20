import { parse, parseExpression } from '@babel/parser'
import type { Identifier } from '@babel/types'
import { expect, it } from 'vitest'
import { extractIdentifiers, isReferencedIdentifier, walkBlockDeclarations, walkIdentifiers } from './babelUtils'

it('references the local binding rather than the alias in a local export', () => {
  const program = parse('const local = 1; export { local as exported }', { sourceType: 'module' }).program
  const references: string[] = []

  walkIdentifiers(program, id => references.push(id.name))

  expect(references).toEqual(['local'])
})

it('treats only the object of a JSX member tag as a reference', () => {
  const expression = parseExpression('<Components.Button />', { plugins: ['jsx'] })
  if (expression.type !== 'JSXElement' || expression.openingElement.name.type !== 'JSXMemberExpression') {
    throw new Error('Expected a JSX member tag')
  }
  const member = expression.openingElement.name

  expect(isReferencedIdentifier(member.object as unknown as Identifier, member, [member])).toBe(true)
  expect(isReferencedIdentifier(member.property as unknown as Identifier, member, [member])).toBe(false)
})

it('extracts the root object of a destructuring member assignment', () => {
  const expression = parseExpression('([obj.value] = source)')
  if (expression.type !== 'AssignmentExpression') {
    throw new Error('Expected an assignment expression')
  }

  expect(extractIdentifiers(expression.left).map(id => id.name)).toEqual(['obj'])
})

it('does not treat function arguments as a context reference', () => {
  const expression = parseExpression('(function () { return arguments[0] + value })')
  const references: string[] = []

  walkIdentifiers(expression, id => references.push(id.name))

  expect(references).toEqual(['value'])
})

it('visits switch var declarations when collecting enclosing block declarations', () => {
  const expression = parseExpression(
    '() => { switch (choice) { case 1: var result = value; break } return result }',
  )
  if (expression.type !== 'ArrowFunctionExpression' || expression.body.type !== 'BlockStatement') {
    throw new Error('Expected a block-bodied arrow function')
  }
  const declarations: string[] = []

  walkBlockDeclarations(expression.body, id => declarations.push(id.name))

  expect(declarations).toEqual(['result', 'result'])
})

it('does not visit private field names as variable references', () => {
  const expression = parseExpression('(class { #value = outside; read() { return this.#value + other } })')
  const references: string[] = []

  walkIdentifiers(expression, id => references.push(id.name))

  expect(references).toEqual(['outside', 'other'])
})

it('recognizes a private field initializer as a referenced identifier', () => {
  const expression = parseExpression('(class { #field = external })')
  if (expression.type !== 'ClassExpression') {
    throw new Error('Expected a class expression')
  }
  const field = expression.body.body[0]
  if (field.type !== 'ClassPrivateProperty' || field.value?.type !== 'Identifier') {
    throw new Error('Expected a private field with an identifier initializer')
  }

  expect(isReferencedIdentifier(field.value, field, [expression, expression.body, field])).toBe(true)
})

it('does not treat loop labels as component references', () => {
  const expression = parseExpression('() => { outer: for (;;) { if (ready) break outer } return result }')
  const references: string[] = []

  walkIdentifiers(expression, id => references.push(id.name))

  expect(references).toEqual(['ready', 'result'])
})

it('does not treat continue labels as component references', () => {
  const expression = parseExpression('() => { outer: for (;;) { if (ready) continue outer } return result }')
  const references: string[] = []

  walkIdentifiers(expression, id => references.push(id.name))

  expect(references).toEqual(['ready', 'result'])
})

it('distinguishes enum member names from initializer references', () => {
  const program = parse('enum Example { Member = external }', { plugins: ['typescript'] }).program
  const declaration = program.body[0]
  if (declaration.type !== 'TSEnumDeclaration') {
    throw new Error('Expected an enum declaration')
  }
  const member = declaration.members[0]
  if (member.id.type !== 'Identifier' || member.initializer?.type !== 'Identifier') {
    throw new Error('Expected an enum member with an identifier initializer')
  }

  expect(isReferencedIdentifier(member.id, member, [declaration, member])).toBe(false)
  expect(isReferencedIdentifier(member.initializer, member, [declaration, member])).toBe(true)
})

it('distinguishes computed and ordinary TypeScript property keys', () => {
  const program = parse('type Example = { [computed]: string; ordinary: string }', { plugins: ['typescript'] }).program
  const declaration = program.body[0]
  if (declaration.type !== 'TSTypeAliasDeclaration' || declaration.typeAnnotation.type !== 'TSTypeLiteral') {
    throw new Error('Expected a type alias with a type literal')
  }
  const [computed, ordinary] = declaration.typeAnnotation.members
  if (computed.type !== 'TSPropertySignature' || computed.key.type !== 'Identifier' ||
      ordinary.type !== 'TSPropertySignature' || ordinary.key.type !== 'Identifier') {
    throw new Error('Expected identifier property signatures')
  }

  expect(isReferencedIdentifier(computed.key, computed, [declaration, computed])).toBe(true)
  expect(isReferencedIdentifier(ordinary.key, ordinary, [declaration, ordinary])).toBe(false)
})

it('keeps declared functions and classes local to their block', () => {
  const expression = parseExpression(
    '() => { function helper() {} class Local {} return helper() + new Local() + outside }',
  )
  const references: string[] = []

  walkIdentifiers(expression, id => references.push(id.name))

  expect(references).toEqual(['outside'])
})
