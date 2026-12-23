import 'dotenv/config'
import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { isEmailConfigured, sendOrderConfirmationEmail } from './emailClient.js'

const app = express()
const PORT = Number(process.env.PORT) || 5050

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || 'http://localhost:5173')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean)

const TOKEN_SECRET =
  process.env.SERVER_TOKEN_SECRET || crypto.randomBytes(32).toString('hex')
const TOKEN_TTL_MS = 12 * 60 * 60 * 1000 // 12 hours

if (!process.env.SERVER_TOKEN_SECRET) {
  console.warn(
    '[warn] SERVER_TOKEN_SECRET is not set — generated an ephemeral secret (tokens reset on restart).'
  )
}

app.use(
  cors({
    origin(origin, callback) {
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`))
    },
  })
)
app.use(express.json({ limit: '100kb' }))

// Rate limit auth & outbound email endpoints
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please wait a minute and try again.' },
})

const bookingEmailLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many booking email requests. Please wait a few minutes.' },
})

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 15,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many login attempts. Please wait 15 minutes.' },
})

// Minimal HMAC-signed token helpers (zero database needed)
function signToken(payload) {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url')
  return `${data}.${sig}`
}

function verifyToken(token) {
  if (!token || !token.includes('.')) return null
  const [data, sig] = token.split('.')
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(data).digest('base64url')
  const sigBuf = Buffer.from(sig || '')
  const expBuf = Buffer.from(expected)
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null
  }
  try {
    const parsed = JSON.parse(Buffer.from(data, 'base64url').toString('utf8'))
    if (!parsed?.exp || Date.now() > parsed.exp) return null
    return parsed
  } catch {
    return null
  }
}

function requireAdminAuth(req, res, next) {
  const authHeader = req.headers.authorization || ''
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
  const verified = verifyToken(token)
  if (!verified || verified.role !== 'admin') {
    return res.status(401).json({ ok: false, error: 'Unauthorized. Please sign in to the Admin Panel.' })
  }
  req.admin = verified
  return next()
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bismi-mutton-email-server',
    emailConfigured: isEmailConfigured(),
    authConfigured: Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD),
  })
})

// Server-verified Admin login -> returns expiring Bearer token
app.post('/api/admin/login', loginLimiter, (req, res) => {
  const adminUser = process.env.ADMIN_USERNAME
  const adminPass = process.env.ADMIN_PASSWORD
  if (!adminUser || !adminPass) {
    return res.status(503).json({
      ok: false,
      error: 'Admin credentials are not configured on the server (set ADMIN_USERNAME and ADMIN_PASSWORD).',
    })
  }

  const { username = '', password = '' } = req.body || {}
  const userMatch =
    typeof username === 'string' &&
    Buffer.byteLength(username) === Buffer.byteLength(adminUser) &&
    crypto.timingSafeEqual(Buffer.from(username), Buffer.from(adminUser))
  const passMatch =
    typeof password === 'string' &&
    Buffer.byteLength(password) === Buffer.byteLength(adminPass) &&
    crypto.timingSafeEqual(Buffer.from(password), Buffer.from(adminPass))

  if (!userMatch || !passMatch) {
    return res.status(401).json({ ok: false, error: 'Invalid username or password.' })
  }

  const token = signToken({
    role: 'admin',
    sub: adminUser,
    exp: Date.now() + TOKEN_TTL_MS,
  })
  return res.json({ ok: true, token, expiresInMs: TOKEN_TTL_MS })
})

// Public endpoint (rate-limited): sends "Booking Request Received" email when customer provides optional email
app.post('/api/email/booking-received', bookingEmailLimiter, async (req, res) => {
  const { to, reference, customerName, pickupText, amountText, items } = req.body || {}

  if (!to || !reference) {
    return res.status(400).json({ ok: false, error: 'Missing required fields: to and reference.' })
  }

  try {
    const result = await sendOrderConfirmationEmail({
      to,
      reference,
      customerName: customerName || 'Customer',
      status: 'Pending Shop Confirmation',
      pickupText,
      amountText,
      items: Array.isArray(items) ? items : [],
    })
    console.log(`[email] Sent booking received email for ${reference} -> ${result.to}`)
    return res.json({ ok: true, ...result })
  } catch (err) {
    console.error(`[email] Booking email failed for ${reference}:`, err.message)
    return res.status(err.statusCode || 502).json({ ok: false, error: err.message })
  }
})

// Protected admin endpoint: sends automatic Order Confirmation / Status Update email to customer
app.post('/api/email/send-order-notification', apiLimiter, requireAdminAuth, async (req, res) => {
  const { to, reference, customerName, status, pickupText, amountText, shopNote, items } = req.body || {}

  if (!to || !reference || !status) {
    return res.status(400).json({
      ok: false,
      error: 'Missing required fields: to, reference, and status.',
    })
  }

  try {
    const result = await sendOrderConfirmationEmail({
      to,
      reference,
      customerName: customerName || 'Customer',
      status,
      pickupText,
      amountText,
      shopNote,
      items: Array.isArray(items) ? items : [],
    })
    console.log(`[email] Sent ${status} email for ${reference} -> ${result.to} (id: ${result.messageId})`)
    return res.json({ ok: true, ...result })
  } catch (err) {
    console.error(`[email] Failed for ${reference}:`, err.message)
    return res.status(err.statusCode || 502).json({ ok: false, error: err.message })
  }
})

app.listen(PORT, () => {
  console.log(`BISMI Email server listening on http://localhost:${PORT}`)
  console.log(`  Email configured: ${isEmailConfigured()}`)
})
