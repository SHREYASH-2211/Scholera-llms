import test from 'node:test'
import assert from 'node:assert/strict'
import { handleCourseNotifications } from '../api/course-notifications.js'

function createResponse() {
  return {
    statusCode: null,
    body: null,
    status(statusCode) {
      this.statusCode = statusCode
      return this
    },
    json(body) {
      this.body = body
      return this
    },
  }
}

const configuredEnv = {
  VITE_SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_SERVICE_ROLE_KEY: 'test-only',
  SMTP_HOST: 'smtp.example.test',
  SMTP_USER: 'test',
  SMTP_PASS: 'test-only',
  SMTP_FROM: 'Scholera <notifications@example.test>',
}

test('notification API rejects methods other than POST', async () => {
  const res = createResponse()
  await handleCourseNotifications({ method: 'GET', headers: {} }, res, configuredEnv)
  assert.equal(res.statusCode, 405)
  assert.equal(res.body.error, 'Method not allowed.')
})

test('notification API requires an authenticated professor session', async () => {
  const res = createResponse()
  await handleCourseNotifications({ method: 'POST', headers: {}, body: { event: 'module_published' } }, res, configuredEnv)
  assert.equal(res.statusCode, 401)
  assert.match(res.body.error, /Sign in as a course professor/)
})

test('notification API rejects unsupported event names before accessing Supabase', async () => {
  const res = createResponse()
  await handleCourseNotifications(
    { method: 'POST', headers: { authorization: 'Bearer test-token' }, body: { event: 'arbitrary' } },
    res,
    configuredEnv,
  )
  assert.equal(res.statusCode, 400)
  assert.equal(res.body.error, 'Unsupported notification event.')
})
