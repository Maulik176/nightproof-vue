import { expect, it } from 'vitest'
import {
  type SchedulerJob,
  SchedulerJobFlags,
  flushPreFlushCbs,
  nextTick,
  queueJob,
  queuePostFlushCb,
} from './scheduler'

it('nightproof lets a non-recursive pre job be queued and run again after flushing', async () => {
  let runs = 0
  const job: SchedulerJob = () => {
    runs++
  }
  job.id = 7
  job.flags = SchedulerJobFlags.PRE
  queueJob(job)
  flushPreFlushCbs()
  expect(runs).toBe(1)
  queueJob(job)
  flushPreFlushCbs()
  expect(runs).toBe(2)
  await nextTick()
})

it('nightproof stops a self-requeueing job after the recursion limit', async () => {
  let calls = 0
  const job: SchedulerJob = () => {
    calls++
    if (calls < 500) queueJob(job)
  }
  job.id = 1
  job.flags = SchedulerJobFlags.ALLOW_RECURSE
  queueJob(job)
  try {
    await nextTick()
  } catch {
    // the recursion error may surface here
  }
  expect(calls).toBe(101)
  expect(
    'Unhandled error during execution of app errorHandler',
  ).toHaveBeenWarned()
})

it('nightproof caps a job requeueing itself a thousand times at 101 runs', async () => {
  let total = 0
  const job: SchedulerJob = () => {
    total++
    if (total < 1000) queueJob(job)
  }
  job.id = 3
  job.flags = SchedulerJobFlags.ALLOW_RECURSE
  queueJob(job)
  try {
    await nextTick()
  } catch {
    // the recursion error may surface here
  }
  expect(total).toBe(101)
  expect(
    'Unhandled error during execution of app errorHandler',
  ).toHaveBeenWarned()
})

it('nightproof names the component in the recursive update error', async () => {
  const job: SchedulerJob = () => {
    queueJob(job)
  }
  job.id = 4
  job.i = { type: { name: 'NightproofCulprit' } } as any
  job.flags = SchedulerJobFlags.ALLOW_RECURSE
  queueJob(job)
  let message = ''
  try {
    await nextTick()
  } catch (e) {
    message = String(e)
  }
  expect(message).toContain('<NightproofCulprit>')
  expect(
    'Unhandled error during execution of app errorHandler',
  ).toHaveBeenWarned()
})

it('nightproof keeps counting recursion across nested flushes via post callbacks', async () => {
  let runs = 0
  const cb: SchedulerJob = () => {
    if (runs < 300) queueJob(job)
  }
  const job: SchedulerJob = () => {
    runs++
    queuePostFlushCb(cb)
  }
  job.id = 9
  queueJob(job)
  try {
    await nextTick()
  } catch {
    // the recursion error may surface here
  }
  expect(runs).toBe(101)
  expect(
    'Unhandled error during execution of app errorHandler',
  ).toHaveBeenWarned()
})

it('nightproof halts an endlessly self-requeueing job at 101 runs', async () => {
  let runs = 0
  const job: SchedulerJob = () => {
    runs++
    queueJob(job)
  }
  job.id = 2
  job.flags = SchedulerJobFlags.ALLOW_RECURSE
  queueJob(job)
  try {
    await nextTick()
  } catch {
    // the recursion error may surface here
  }
  expect(runs).toBe(101)
  expect(
    'Unhandled error during execution of app errorHandler',
  ).toHaveBeenWarned()
})
