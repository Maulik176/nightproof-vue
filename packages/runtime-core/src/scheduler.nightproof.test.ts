import { expect, it } from 'vitest'
import { type SchedulerJob, SchedulerJobFlags, nextTick, queueJob } from './scheduler'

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
