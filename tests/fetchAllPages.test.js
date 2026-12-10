import test from 'node:test'
import assert from 'node:assert/strict'
import { fetchAllPages } from '../src/lib/fetchAllPages.js'

test('fetchAllPages reads every row when the REST response is capped at 25', async () => {
  const expected = Array.from({ length: 120 }, (_, index) => ({ id: index + 1 }))
  const requestedRanges = []

  const actual = await fetchAllPages(async (start, end) => {
    requestedRanges.push([start, end])
    return {
      data: expected.slice(start, Math.min(end + 1, start + 25)),
      count: expected.length,
      error: null,
    }
  })

  assert.deepEqual(actual, expected)
  assert.equal(requestedRanges.length, 5)
  assert.deepEqual(requestedRanges.map(([start]) => start), [0, 25, 50, 75, 100])
})

test('fetchAllPages returns an empty result without retrying an empty page', async () => {
  let requests = 0
  const actual = await fetchAllPages(async () => {
    requests += 1
    return { data: [], count: 0, error: null }
  })

  assert.deepEqual(actual, [])
  assert.equal(requests, 1)
})
