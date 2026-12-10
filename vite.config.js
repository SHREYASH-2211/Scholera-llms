import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { handleCourseNotifications } from './api/course-notifications.js'

function courseNotificationApi(env) {
  return {
    name: 'course-notification-api',
    configureServer(server) {
      server.middlewares.use('/api/course-notifications', async (req, res, next) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ error: 'Method not allowed.' }))
          return
        }

        try {
          const chunks = []
          let size = 0
          for await (const chunk of req) {
            size += chunk.length
            if (size > 64 * 1024) {
              res.statusCode = 413
              res.end(JSON.stringify({ error: 'Request body is too large.' }))
              return
            }
            chunks.push(chunk)
          }
          req.body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
        } catch {
          res.statusCode = 400
          res.end(JSON.stringify({ error: 'Request body must be valid JSON.' }))
          return
        }

        res.setHeader('Content-Type', 'application/json')
        const response = {
          status(statusCode) {
            res.statusCode = statusCode
            return this
          },
          json(payload) {
            res.end(JSON.stringify(payload))
          },
        }
        try {
          await handleCourseNotifications(req, response, env)
        } catch (error) {
          next(error)
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), courseNotificationApi(env)],
  }
})
