import 'dotenv/config'
import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import { isWhatsAppConfigured, sendWhatsAppCloudMessage } from './whatsappClient.js'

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
      // Allow non-browser requests (curl, Meta webhook) or configured origins
      if (!origin || ALLOWED_ORIGINS.includes(origin)) {
        return callback(null, true)
      }
      return callback(new Error(`Origin ${origin} not allowed by CORS`))
    },
  })
)
app.use(express.json({ limit: '100kb' }))

// Rate limit auth & outbound messaging endpoints
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many requests. Please wait a minute and try again.' },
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
    service: 'bismi-mutton-whatsapp-server',
    whatsappConfigured: isWhatsAppConfigured(),
    mode: (process.env.WHATSAPP_MODE || 'template').toLowerCase(),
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

// Protected endpoint: sends silent WhatsApp notification via Meta Cloud API
app.post('/api/whatsapp/send-order-notification', apiLimiter, requireAdminAuth, async (req, res) => {
  const { to, reference, customerName, status, pickupText, amountText, message } = req.body || {}

  if (!to || !reference || !status) {
    return res.status(400).json({
      ok: false,
      error: 'Missing required fields: to, reference, and status.',
    })
  }

  try {
    const result = await sendWhatsAppCloudMessage({
      to,
      reference,
      customerName: customerName || 'Customer',
      status,
      pickupText: pickupText || 'As scheduled',
      amountText: amountText || 'Confirmed in store',
      message: message || `Your BISMI MUTTON SHOP order ${reference} status is now: ${status}.`,
    })
    console.log(`[whatsapp] Sent ${status} notification for ${reference} -> ${result.to} (id: ${result.messageId})`)
    return res.json({ ok: true, ...result })
  } catch (err) {
    console.error(`[whatsapp] Failed for ${reference}:`, err.message)
    return res.status(err.statusCode || 502).json({
      ok: false,
      error: err.message,
      metaError: err.metaError || undefined,
    })
  }
})

// Meta Webhook verification (GET challenge)
app.get('/api/whatsapp/webhook', (req, res) => {
  const verifyToken = process.env.WHATSAPP_WEBHOOK_VERIFY_TOKEN
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']

  if (verifyToken && mode === 'subscribe' && token === verifyToken) {
    return res.status(200).send(challenge)
  }
  return res.sendStatus(403)
})

// Meta Webhook event receiver (logs sent/delivered/read/failed receipts)
app.post('/api/whatsapp/webhook', (req, res) => {
  const statuses =
    req.body?.entry?.[0]?.changes?.[0]?.value?.statuses || []
  for (const s of statuses) {
    console.log(`[webhook] id=${s.id} recipient=${s.recipient_id} status=${s.status}`)
    if (s.errors?.length) {
      console.error('[webhook] errors:', JSON.stringify(s.errors))
    }
  }
  // Always return 200 quickly so Meta doesn't retry delivery
  res.sendStatus(200)
})

app.listen(PORT, () => {
  console.log(`BISMI WhatsApp server listening on http://localhost:${PORT}`)
  console.log(`  WhatsApp configured: ${isWhatsAppConfigured()}`)
  console.log(`  Message mode: ${(process.env.WHATSAPP_MODE || 'template').toLowerCase()}`)
})
