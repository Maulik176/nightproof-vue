import { describe, expect, it } from 'vitest'
import type { Node } from '@babel/types'
import { parseExpression } from '@babel/parser'
import {
  walkIdentifiers,
  extractIdentifiers,
  isReferencedIdentifier,
  walkBlockDeclarations,
} from './babelUtils'

describe('isReferencedIdentifier nightproof', () => {
  it('does not treat the arguments keyword as a referenced identifier', () => {
    const id = { type: 'Identifier', name: 'arguments' } as any
    const parent = {
      type: 'ExpressionStatement',
      expression: id,
    } as unknown as Node
    expect(isReferencedIdentifier(id, parent, [parent, id])).toBe(false)
  })

  it('walkBlockDeclarations reports names of function and class declarations', () => {
    const fn = { type: 'Identifier', name: 'foo' }
    const cls = { type: 'Identifier', name: 'Bar' }
    const block = {
      type: 'BlockStatement',
      body: [
        { type: 'FunctionDeclaration', id: fn },
        { type: 'ClassDeclaration', id: cls },
      ],
    } as any
    const names: string[] = []
    walkBlockDeclarations(block, id => names.push(id.name))
    expect(names).toEqual(['foo', 'Bar'])
  })

  it('walkBlockDeclarations visits var declarations in switch cases in the var pass', () => {
    const a = { type: 'Identifier', name: 'a' }
    const b = { type: 'Identifier', name: 'b' }
    const block = {
      type: 'BlockStatement',
      body: [
        {
          type: 'SwitchStatement',
          cases: [
            {
              type: 'SwitchCase',
              consequent: [
                {
                  type: 'VariableDeclaration',
                  kind: 'var',
                  declarations: [{ type: 'VariableDeclarator', id: a }],
                },
                {
                  type: 'VariableDeclaration',
                  kind: 'let',
                  declarations: [{ type: 'VariableDeclarator', id: b }],
                },
              ],
            },
          ],
        },
      ],
    } as any
    const names: string[] = []
    walkBlockDeclarations(block, id => names.push(id.name))
    expect(names).toEqual(['a', 'a', 'b'])
  })

  it('walkBlockDeclarations reports a lexical switch case declaration only once', () => {
    const c = { type: 'Identifier', name: 'c' }
    const block = {
      type: 'BlockStatement',
      body: [
        {
          type: 'SwitchStatement',
          cases: [
            {
              type: 'SwitchCase',
              consequent: [
                {
                  type: 'VariableDeclaration',
                  kind: 'const',
                  declarations: [{ type: 'VariableDeclarator', id: c }],
                },
              ],
            },
          ],
        },
      ],
    } as any
    const names: string[] = []
    walkBlockDeclarations(block, id => names.push(id.name))
    expect(names).toEqual(['c'])
  })

  it('isReferencedIdentifier treats only the object of a JSX member tag as referenced', () => {
    const object = { type: 'JSXIdentifier', name: 'Components' } as any
    const property = { type: 'JSXIdentifier', name: 'Button' } as any
    const parent = {
      type: 'JSXMemberExpression',
      object,
      property,
    } as unknown as Node
    expect(isReferencedIdentifier(object, parent, [parent, object])).toBe(true)
    expect(isReferencedIdentifier(property, parent, [parent, property])).toBe(
      false,
    )
  })

  it('isReferencedIdentifier does not treat the identifier inside a private name as referenced', () => {
    const id = { type: 'Identifier', name: 'secret' } as any
    const parent = { type: 'PrivateName', id } as unknown as Node
    expect(isReferencedIdentifier(id, parent, [parent, id])).toBe(false)
  })

  it('isReferencedIdentifier treats a private class property initializer as referenced but not its key', () => {
    const key = { type: 'PrivateName', id: { type: 'Identifier', name: 'k' } }
    const value = { type: 'Identifier', name: 'ext' } as any
    const parent = {
      type: 'ClassPrivateProperty',
      key,
      value,
    } as unknown as Node
    expect(isReferencedIdentifier(value, parent, [parent, value])).toBe(true)
  })

  it('isReferencedIdentifier does not treat a loop label as referenced', () => {
    const label = { type: 'Identifier', name: 'outer' } as any
    const parent = {
      type: 'LabeledStatement',
      label,
      body: { type: 'EmptyStatement' },
    } as unknown as Node
    expect(isReferencedIdentifier(label, parent, [parent, label])).toBe(false)
  })

  it('isReferencedIdentifier does not treat break or continue labels as referenced', () => {
    const results = ['BreakStatement', 'ContinueStatement'].map(type => {
      const label = { type: 'Identifier', name: 'outer' } as any
      const parent = { type, label } as unknown as Node
      return isReferencedIdentifier(label, parent, [parent, label])
    })
    expect(results).toEqual([false, false])
  })

  it('isReferencedIdentifier treats the local of an aliased export specifier as referenced but not the exported name', () => {
    const local = { type: 'Identifier', name: 'foo' } as any
    const exported = { type: 'Identifier', name: 'bar' } as any
    const parent = {
      type: 'ExportSpecifier',
      local,
      exported,
    } as unknown as Node
    expect(isReferencedIdentifier(local, parent, [parent, local])).toBe(true)
    expect(isReferencedIdentifier(exported, parent, [parent, exported])).toBe(
      false,
    )
  })

  it('isReferencedIdentifier treats an enum member initializer as referenced but not the member name', () => {
    const id = { type: 'Identifier', name: 'A' } as any
    const initializer = { type: 'Identifier', name: 'ext' } as any
    const parent = { type: 'TSEnumMember', id, initializer } as unknown as Node
    expect(isReferencedIdentifier(initializer, parent, [parent, initializer])).toBe(
      true,
    )
    expect(isReferencedIdentifier(id, parent, [parent, id])).toBe(false)
  })

  it('isReferencedIdentifier treats a computed type property key as referenced but not a plain key', () => {
    const key = { type: 'Identifier', name: 'k' } as any
    const computedParent = {
      type: 'TSPropertySignature',
      key,
      computed: true,
    } as unknown as Node
    const plainParent = {
      type: 'TSPropertySignature',
      key,
      computed: false,
    } as unknown as Node
    expect(
      isReferencedIdentifier(key, computedParent, [computedParent, key]),
    ).toBe(true)
    expect(isReferencedIdentifier(key, plainParent, [plainParent, key])).toBe(
      false,
    )
  })

  it('isReferencedIdentifier treats the local of an export specifier as unreferenced only when re-exported from a source', () => {
    const local = { type: 'Identifier', name: 'foo' } as any
    const parent = {
      type: 'ExportSpecifier',
      local,
      exported: local,
    } as unknown as Node
    const reExport = {
      type: 'ExportNamedDeclaration',
      source: { type: 'StringLiteral', value: 'x' },
    } as unknown as Node
    const localExport = {
      type: 'ExportNamedDeclaration',
      source: null,
    } as unknown as Node
    expect(isReferencedIdentifier(local, parent, [reExport, parent])).toBe(false)
    expect(isReferencedIdentifier(local, parent, [localExport, parent])).toBe(
      true,
    )
  })

  it('walkIdentifiers keeps an outer parameter local after a nested function shadowing it ends', () => {
    const ast = parseExpression('(x) => { (x => x); return x }')
    const reported: string[] = []
    walkIdentifiers(ast, id => reported.push(id.name))
    expect(reported).toEqual([])
  })

  it('walkIdentifiers marks object properties inside a destructuring pattern as pattern members', () => {
    const ast = parseExpression('({ a } = obj)')
    const flags: unknown[] = []
    walkIdentifiers(ast, (id, parent) => {
      if (id.name === 'a' && parent && parent.type === 'ObjectProperty') {
        flags.push((parent as any).inPattern)
      }
    })
    expect(flags.length).toBeGreaterThan(0)
    expect(flags.every(flag => flag === true)).toBe(true)
  })

  it('walkIdentifiers keeps a middle scope local after a doubly nested shadowing function ends', () => {
    const ast = parseExpression('(x) => { (x => { (x => x); return x }); }')
    const reported: string[] = []
    walkIdentifiers(ast, id => reported.push(id.name))
    expect(reported).toEqual([])
  })

  it('extractIdentifiers returns the root object of a member expression target', () => {
    const obj = { type: 'Identifier', name: 'obj' }
    const member = {
      type: 'MemberExpression',
      object: obj,
      property: { type: 'Identifier', name: 'value' },
      computed: false,
    } as any
    const result = extractIdentifiers(member)
    expect(result).toHaveLength(1)
    expect(result[0].name).toBe('obj')
  })

  it('walkIdentifiers treats a function declared in a block as local for later references', () => {
    const ast = parseExpression('() => { { function inner() {} inner() } }')
    const reported: string[] = []
    walkIdentifiers(ast, id => reported.push(id.name))
    expect(reported).toEqual([])
  })

  it('isReferencedIdentifier treats the value of a flow object type property as referenced but not its key', () => {
    const key = { type: 'Identifier', name: 'k' } as any
    const value = { type: 'Identifier', name: 'v' } as any
    const parent = { type: 'ObjectTypeProperty', key, value } as unknown as Node
    expect(isReferencedIdentifier(value, parent, [parent, value])).toBe(true)
    expect(isReferencedIdentifier(key, parent, [parent, key])).toBe(false)
  })

  it('walkIdentifiers skips expressions nested inside type annotations', () => {
    const ast = parseExpression('x as { [k.j]: number }', {
      plugins: ['typescript'],
    })
    const reported: string[] = []
    walkIdentifiers(ast, id => reported.push(id.name))
    expect(reported).toEqual(['x'])
  })
})
