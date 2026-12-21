import { expect, it } from 'vitest'
import {
  type TestElement,
  defineComponent,
  h,
  nextTick,
  nodeOps,
  ref,
  render,
  serializeInner,
  triggerEvent,
} from '@vue/runtime-test'

it('defers a function-style options watcher until its value changes', async () => {
  const previousCompat = __COMPAT__
  __COMPAT__ = false
  try {
    const calls: number[][] = []
    const Counter = defineComponent({
      data: () => ({ count: 1 }),
      watch: {
        count(value: number, oldValue: number) {
          calls.push([value, oldValue])
        },
      },
      render() {
        return h('button', { onClick: () => this.count++ }, String(this.count))
      },
    })
    const root = nodeOps.createElement('div')
    render(h(Counter), root)
    expect(calls).toEqual([])
    triggerEvent(root.children[0] as TestElement, 'click')
    await nextTick()
    expect(calls).toEqual([[2, 1]])
  } finally {
    __COMPAT__ = previousCompat
  }
})

it('writes through an injected ref when assigning on the component instance', async () => {
  const count = ref(1)
  const Child = defineComponent({
    inject: ['count'],
    render() {
      return h('button', { onClick: () => (this.count = 7) }, String(this.count))
    },
  })
  const Parent = defineComponent({
    provide: () => ({ count }),
    render: () => h(Child),
  })
  const root = nodeOps.createElement('div')
  render(h(Parent), root)
  expect(serializeInner(root)).toBe('<button>1</button>')
  triggerEvent(root.children[0] as TestElement, 'click')
  await nextTick()
  expect(count.value).toBe(7)
  expect(serializeInner(root)).toBe('<button>7</button>')
})

it('renders component state accessed through this in an object-style computed getter', () => {
  const Counter = defineComponent({
    data: () => ({ count: 2 }),
    computed: {
      doubled: {
        get(this: { count: number }) {
          return this.count * 2
        },
        set(value: number) {
          this.count = value / 2
        },
      },
    },
    render() {
      return h('span', String(this.doubled))
    },
  })
  const root = nodeOps.createElement('div')
  render(h(Counter), root)
  expect(serializeInner(root)).toBe('<span>4</span>')
})

it('updates component state through a writable computed setter using this', async () => {
  const Counter = defineComponent({
    data: () => ({ count: 2 }),
    computed: {
      doubled: {
        get(this: { count: number }) {
          return this.count * 2
        },
        set(this: { count: number }, value: number) {
          this.count = value / 2
        },
      },
    },
    render() {
      return h(
        'button',
        { onClick: () => (this.doubled = 10) },
        String(this.count),
      )
    },
  })
  const root = nodeOps.createElement('div')
  render(h(Counter), root)
  expect(serializeInner(root)).toBe('<button>2</button>')
  triggerEvent(root.children[0] as TestElement, 'click')
  await nextTick()
  expect(serializeInner(root)).toBe('<button>5</button>')
})

it('updates child state when a parent assigns an exposed property', async () => {
  const Child = defineComponent({
    expose: ['count'],
    data: () => ({ count: 1 }),
    render() {
      return h('span', String(this.count))
    },
  })
  const Parent = defineComponent({
    mounted() {
      ;(this.$refs.child as unknown as { count: number }).count = 7
    },
    render() {
      return h(Child, { ref: 'child' })
    },
  })
  const root = nodeOps.createElement('div')
  render(h(Parent), root)
  await nextTick()
  expect(serializeInner(root)).toBe('<span>7</span>')
})

it('does not restrict the public instance using expose from an extended component', () => {
  const Base = defineComponent({
    expose: ['visible'],
    data: () => ({ visible: 1, other: 2 }),
  })
  const Child = defineComponent({
    extends: Base,
    render: () => h('span'),
  })
  let child: { visible: number; other: number } | undefined
  const Parent = defineComponent({
    mounted() {
      child = this.$refs.child as unknown as { visible: number; other: number }
    },
    render: () => h(Child, { ref: 'child' }),
  })
  const root = nodeOps.createElement('div')
  const previousDev = __DEV__
  __DEV__ = false
  try {
    render(h(Parent), root)
    expect(child?.visible).toBe(1)
    expect(child?.other).toBe(2)
  } finally {
    __DEV__ = previousDev
  }
})

it('updates the rendered count through a detached click method in production', async () => {
  const previousDev = __DEV__
  __DEV__ = false
  try {
    const Counter = defineComponent({
      data: () => ({ count: 0 }),
      methods: {
        increment() {
          this.count++
        },
      },
      render() {
        return h('button', { onClick: this.increment }, String(this.count))
      },
    })
    const root = nodeOps.createElement('div')
    render(h(Counter), root)
    expect(serializeInner(root)).toBe('<button>0</button>')
    triggerEvent(root.children[0] as TestElement, 'click')
    await nextTick()
    expect(serializeInner(root)).toBe('<button>1</button>')
  } finally {
    __DEV__ = previousDev
  }
})
