import test from 'node:test'
import assert from 'node:assert/strict'
import { isMissingMultiCourseMigration } from '../src/lib/format.js'

test('identifies a missing multi-course column migration', () => {
  assert.equal(isMissingMultiCourseMigration({
    code: '42703',
    message: 'column courses.semester does not exist',
  }), true)
})

test('does not classify unrelated database errors as a missing migration', () => {
  assert.equal(isMissingMultiCourseMigration({
    code: '08006',
    message: 'connection failure',
  }), false)
  assert.equal(isMissingMultiCourseMigration({
    code: '42703',
    message: 'column courses.title does not exist',
  }), false)
})
