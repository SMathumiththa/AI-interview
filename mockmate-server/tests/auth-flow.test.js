import test from 'node:test'
import assert from 'node:assert/strict'

const originalEnv = { ...process.env }

process.env.SMTP_HOST = ''
process.env.SMTP_USER = ''
process.env.SMTP_PASS = ''

const { app } = await import(`../server.js?${Date.now()}`)

test('send-code works in demo mode without SMTP config', async () => {
  const server = app.listen(0)
  const { port } = server.address()

  try {
    const response = await fetch(`http://127.0.0.1:${port}/api/auth/send-code`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: 'demo@example.com',
        name: 'Demo User',
        password: 'DemoPass!123',
      }),
    })

    assert.equal(response.status, 200)
    const data = await response.json()
    assert.match(data.message, /demo|Demo/i)
    assert.match(String(data.demoCode ?? ''), /^\d{6}$/)
  } finally {
    server.close()
    Object.keys(process.env).forEach((key) => {
      if (!(key in originalEnv)) delete process.env[key]
    })
    Object.assign(process.env, originalEnv)
  }
})
