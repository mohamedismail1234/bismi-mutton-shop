import 'dotenv/config'
import crypto from 'node:crypto'
import express from 'express'
import cors from 'cors'
import rateLimit from 'express-rate-limit'
import {
  isEmailConfigured,
  isValidEmail,
  sendOrderConfirmationEmail,
  sendSupportTicketEmail,
} from './emailClient.js'
import {
  createContactInquiry,
  createCustomer,
  createGalleryItem,
  createLoginLog,
  createNutritionItem,
  createOrder,
  createProduct,
  createSupportTicket,
  deleteGalleryItemById,
  deleteNutritionItemById,
  deleteOrderById,
  deleteProductById,
  findCustomerByEmail,
  findCustomerById,
  findCustomerByMobile,
  findCustomerByProviderId,
  findOrderById,
  findOrderByIdForCustomer,
  getDbMode,
  initDataStore,
  listAllCustomers,
  listAllOrders,
  listContactInquiries,
  listGalleryItems,
  listLoginLogs,
  listNutritionItems,
  listOrdersByCustomerId,
  listProducts,
  listSupportTicketsByCustomerId,
  resetCatalogDefaults,
  updateCustomerById,
  updateGalleryItemById,
  updateNutritionItemById,
  updateOrderById,
  updateOrderForCustomer,
  updateProductById,
} from './dataStore.js'
import {
  buildOAuthAuthUrl,
  exchangeOAuthCodeAndFetchProfile,
  getConfiguredOAuthProviders,
  getProviderEnvKeys,
  getProviderLabel,
  isSupportedOAuthProvider,
} from './oauthClient.js'

const app = express()
const PORT = Number(process.env.PORT) || 5050

if (process.env.VERCEL) {
  app.set('trust proxy', 1)
}

function normalizeOrigin(value) {
  return String(value || '').trim().replace(/\/+$/, '')
}

function expandOriginVariants(value) {
  const normalized = normalizeOrigin(value)
  if (!normalized) return []
  try {
    const parsed = new URL(normalized)
    const variants = [parsed.origin]
    const host = parsed.hostname
    const isLocalOrIp = host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host)
    if (!isLocalOrIp && !host.endsWith('.vercel.app')) {
      const alt = new URL(parsed.origin)
      alt.hostname = host.startsWith('www.') ? host.slice(4) : `www.${host}`
      variants.push(alt.origin)
    }
    return variants
  } catch {
    return []
  }
}

const ALLOWED_ORIGINS = [
  ...new Set(
    [
      ...(process.env.ALLOWED_ORIGINS || 'http://localhost:5173').split(','),
      ...(process.env.VERCEL_URL ? [`https://${process.env.VERCEL_URL}`] : []),
      ...(process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? [`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`]
        : []),
    ].flatMap(expandOriginVariants)
  ),
]

const TOKEN_SECRET =
  process.env.SERVER_TOKEN_SECRET || crypto.randomBytes(32).toString('hex')
const ADMIN_TOKEN_TTL_MS = 12 * 60 * 60 * 1000 // 12 hours
const CUSTOMER_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

const ORDER_STATUS_PENDING = new Set(['Pending Shop Confirmation', 'Order Placed'])
const ORDER_STATUS_PROCESSING = new Set([
  'Confirmed',
  'Order Confirmed',
  'Preparing Your Order',
  'Ready for Pickup',
  'Ready for Delivery',
  'Out for Delivery',
])
const ORDER_STATUS_COMPLETED = new Set(['Delivered', 'Completed'])
const CANCELLABLE_STATUSES = new Set([
  'Pending Shop Confirmation',
  'Order Placed',
  'Confirmed',
  'Order Confirmed',
  'Preparing Your Order',
])

const ALLOWED_SUPPORT_CATEGORIES = new Set([
  'Order Issue',
  'Payment Issue',
  'Delivery Issue',
  'Quality Concern',
  'Cancellation & Refund',
  'General Inquiry',
])

if (!process.env.SERVER_TOKEN_SECRET) {
  console.warn(
    '[warn] SERVER_TOKEN_SECRET is not set — generated an ephemeral secret (tokens reset on restart).'
  )
}

function resolveRequestOrigin(req) {
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http')
    .split(',')[0]
    .trim()
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`)
    .split(',')[0]
    .trim()
  return `${proto}://${host}`
}

function isOriginAllowed(origin, req) {
  if (!origin) return true
  const normalized = normalizeOrigin(origin)
  if (ALLOWED_ORIGINS.includes(normalized)) return true
  const requestOrigin = normalizeOrigin(resolveRequestOrigin(req))
  return normalized === requestOrigin
}

app.use(
  cors((req, callback) => {
    const origin = req.headers.origin
    if (isOriginAllowed(origin, req)) {
      return callback(null, { origin: true })
    }
    const err = new Error(`Origin ${origin} not allowed by CORS`)
    err.statusCode = 403
    return callback(err)
  })
)
app.use(express.json({ limit: '2mb' }))

app.use(async (_req, res, next) => {
  try {
    await initDataStore()
    return next()
  } catch (err) {
    console.error('[db:init] error:', err)
    return res.status(500).json({ ok: false, error: 'Database initialization failed.' })
  }
})

// Rate limit auth & outbound email endpoints
const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 60,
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
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { ok: false, error: 'Too many login attempts. Please wait 15 minutes.' },
})

// ---------- Security & Formatting Helpers ----------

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

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex')
  return { salt, hash }
}

function verifyPassword(password, salt, storedHash) {
  if (!password || !salt || !storedHash) return false
  const derived = crypto.scryptSync(String(password), salt, 64)
  const expected = Buffer.from(storedHash, 'hex')
  if (derived.length !== expected.length) return false
  return crypto.timingSafeEqual(derived, expected)
}

function normalizeMobile(value) {
  const digits = String(value || '').replace(/\D/g, '')
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2)
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1)
  }
  return digits
}

function isValidIndianMobile(mobile) {
  return /^[6-9]\d{9}$/.test(mobile)
}

function generateId(prefix) {
  const now = new Date()
  const yy = String(now.getFullYear()).slice(-2)
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase()
  return `${prefix}-${yy}${mm}${dd}-${rand}`
}

function sanitizeCustomer(customer) {
  if (!customer) return null
  return {
    customerId: customer.customerId,
    fullName: customer.fullName || '',
    mobile: customer.mobile || '',
    email: customer.email || '',
    profilePicture: customer.profilePicture || '',
    deliveryAddress: customer.deliveryAddress || '',
    city: customer.city || 'Peravurani',
    district: customer.district || 'Thanjavur',
    state: customer.state || 'Tamil Nadu',
    pincode: customer.pincode || '',
    authProvider: customer.authProvider || 'local',
    lastLoginProvider: customer.lastLoginProvider || customer.authProvider || 'local',
    socialUsername: customer.socialUsername || '',
    lastLoginAt: customer.lastLoginAt || customer.updatedAt || customer.createdAt || null,
    loginCount: Number(customer.loginCount || 1),
    hasPassword: Boolean(customer.passwordHash),
    createdAt: customer.createdAt || null,
    updatedAt: customer.updatedAt || null,
  }
}

function getClientIp(req) {
  const fwd = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  return fwd || req.ip || req.socket?.remoteAddress || ''
}

async function recordLoginEvent(customer, provider, req, { incrementCount = true } = {}) {
  const now = new Date().toISOString()
  let latestCustomer = customer
  if (incrementCount) {
    const nextCount = Number(customer.loginCount || 0) + 1
    const updated = await updateCustomerById(customer.customerId, {
      lastLoginAt: now,
      lastLoginProvider: provider,
      loginCount: nextCount,
    })
    if (updated) latestCustomer = updated
  }

  try {
    await createLoginLog({
      logId: generateId('LOG'),
      customerId: latestCustomer.customerId,
      fullName: latestCustomer.fullName || '',
      email: latestCustomer.email || '',
      mobile: latestCustomer.mobile || '',
      socialUsername: latestCustomer.socialUsername || '',
      profilePicture: latestCustomer.profilePicture || '',
      provider,
      ipAddress: getClientIp(req).slice(0, 64),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 240),
      loginAt: now,
    })
  } catch (err) {
    console.warn('[loginLog] failed to write login event:', err.message)
  }

  return latestCustomer
}

function resolveCallbackBase(req) {
  const configured = (process.env.OAUTH_CALLBACK_BASE_URL || '').trim().replace(/\/+$/, '')
  if (configured) return configured
  const proto = String(req.headers['x-forwarded-proto'] || req.protocol || 'http').split(',')[0].trim()
  const host = String(req.headers['x-forwarded-host'] || req.headers.host || `localhost:${PORT}`).split(',')[0].trim()
  return `${proto}://${host}`
}

function resolveSafeFrontendOrigin(candidate, req) {
  const fallback = resolveCallbackBase(req)
  const raw = normalizeOrigin(candidate)
  if (!raw) return fallback
  try {
    const parsed = new URL(raw)
    if (parsed.origin === fallback || isOriginAllowed(parsed.origin, req)) {
      return parsed.origin
    }
  } catch {
    // Ignore malformed origin
  }
  return fallback
}

function sanitizeRedirectPath(value) {
  const p = String(value || '/customer/orders').trim()
  if (p.startsWith('/') && !p.startsWith('//')) return p
  return '/customer/orders'
}

function sanitizeOrder(order) {
  if (!order) return null
  return {
    orderId: order.orderId,
    orderDate: order.orderDate,
    items: Array.isArray(order.items) ? order.items : [],
    totalQuantityKg: Number(order.totalQuantityKg || 0),
    totalSummaryText: order.totalSummaryText || '',
    totalAmount: Number(order.totalAmount || 0),
    paymentMethod: order.paymentMethod || 'Cash on Delivery / Pickup',
    paymentStatus: order.paymentStatus || 'Pending',
    deliveryAddress: order.deliveryAddress || '',
    preferredDate: order.preferredDate || '',
    preferredTime: order.preferredTime || '',
    instructions: order.instructions || '',
    status: order.status || 'Order Placed',
    cancelReason: order.cancelReason || '',
    statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory : [],
    canCancel: CANCELLABLE_STATUSES.has(order.status),
  }
}

function extractBearerToken(req) {
  const authHeader = req.headers.authorization || ''
  return authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : ''
}

function requireAdminAuth(req, res, next) {
  const verified = verifyToken(extractBearerToken(req))
  if (!verified || verified.role !== 'admin') {
    return res.status(401).json({ ok: false, error: 'Unauthorized. Please sign in to the Admin Panel.' })
  }
  req.admin = verified
  return next()
}

function requireCustomerAuth(req, res, next) {
  const verified = verifyToken(extractBearerToken(req))
  if (!verified || verified.role !== 'customer' || !verified.sub) {
    return res.status(401).json({ ok: false, error: 'Unauthorized. Please sign in to your customer account.' })
  }
  req.customer = verified
  return next()
}

function matchesOrderFilter(order, filter) {
  const normalized = String(filter || 'all').trim().toLowerCase()
  if (!normalized || normalized === 'all' || normalized === 'all orders') return true
  if (normalized === 'pending') return ORDER_STATUS_PENDING.has(order.status)
  if (normalized === 'processing') return ORDER_STATUS_PROCESSING.has(order.status)
  if (normalized === 'delivered' || normalized === 'completed') {
    return ORDER_STATUS_COMPLETED.has(order.status)
  }
  if (normalized === 'cancelled') return order.status === 'Cancelled'
  return order.status.toLowerCase() === normalized
}

// ---------- Health ----------

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    service: 'bismi-mutton-server',
    dbMode: getDbMode(),
    emailConfigured: isEmailConfigured(),
    authConfigured: Boolean(process.env.ADMIN_USERNAME && process.env.ADMIN_PASSWORD),
    oauthProviders: getConfiguredOAuthProviders(),
  })
})

// ---------- Admin Auth & Email Routes (Preserved) ----------

app.post('/api/admin/login', loginLimiter, (req, res) => {
  const adminUser = String(process.env.ADMIN_USERNAME || '').trim()
  const adminPass = process.env.ADMIN_PASSWORD
  if (!adminUser || !adminPass) {
    return res.status(503).json({
      ok: false,
      error: 'Admin credentials are not configured on the server (set ADMIN_USERNAME and ADMIN_PASSWORD).',
    })
  }

  const { username = '', password = '' } = req.body || {}
  const trimmedUsername = typeof username === 'string' ? username.trim() : ''
  const userMatch =
    Buffer.byteLength(trimmedUsername) === Buffer.byteLength(adminUser) &&
    crypto.timingSafeEqual(Buffer.from(trimmedUsername), Buffer.from(adminUser))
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
    exp: Date.now() + ADMIN_TOKEN_TTL_MS,
  })
  return res.json({ ok: true, token, expiresInMs: ADMIN_TOKEN_TTL_MS })
})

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

// ---------- Unified Customer Authentication ----------

app.post('/api/customer/auth/register', loginLimiter, async (req, res) => {
  try {
    const fullName = String(req.body?.fullName || '').trim()
    const mobile = normalizeMobile(req.body?.mobile)
    const email = String(req.body?.email || '').trim().toLowerCase()
    const password = String(req.body?.password || '')

    if (fullName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Please enter your full name (at least 2 characters).' })
    }
    if (!isValidIndianMobile(mobile)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit Indian mobile number.' })
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' })
    }
    if (password.length < 6) {
      return res.status(400).json({ ok: false, error: 'Password must be at least 6 characters long.' })
    }

    const existingMobile = await findCustomerByMobile(mobile)
    if (existingMobile) {
      return res.status(409).json({ ok: false, error: 'An account with this mobile number already exists. Please sign in.' })
    }
    if (email) {
      const existingEmail = await findCustomerByEmail(email)
      if (existingEmail) {
        return res.status(409).json({ ok: false, error: 'An account with this email address already exists.' })
      }
    }

    const { salt, hash } = hashPassword(password)
    const customerId = generateId('CUST')

    const created = await createCustomer({
      customerId,
      fullName,
      mobile,
      email,
      passwordHash: hash,
      passwordSalt: salt,
      authProvider: 'local',
      lastLoginProvider: 'local',
      loginCount: 1,
      profilePicture: '',
      deliveryAddress: '',
      city: 'Peravurani',
      district: 'Thanjavur',
      state: 'Tamil Nadu',
      pincode: '',
    })

    await recordLoginEvent(created, 'local', req, { incrementCount: false })

    const token = signToken({
      role: 'customer',
      sub: created.customerId,
      exp: Date.now() + CUSTOMER_TOKEN_TTL_MS,
    })

    return res.status(201).json({
      ok: true,
      token,
      expiresInMs: CUSTOMER_TOKEN_TTL_MS,
      customer: sanitizeCustomer(created),
    })
  } catch (err) {
    console.error('[customer:register] error:', err)
    return res.status(500).json({ ok: false, error: 'Could not create your account right now.' })
  }
})

app.post('/api/customer/auth/login', loginLimiter, async (req, res) => {
  try {
    const identifierRaw = String(req.body?.identifier || req.body?.mobile || req.body?.email || '').trim()
    const password = String(req.body?.password || '')

    if (!identifierRaw || !password) {
      return res.status(400).json({ ok: false, error: 'Enter your mobile number (or email) and password.' })
    }

    const customer = identifierRaw.includes('@')
      ? await findCustomerByEmail(identifierRaw)
      : await findCustomerByMobile(normalizeMobile(identifierRaw))

    if (!customer || !customer.passwordHash || !verifyPassword(password, customer.passwordSalt, customer.passwordHash)) {
      return res.status(401).json({ ok: false, error: 'Invalid credentials. Please check and try again.' })
    }

    const updated = await recordLoginEvent(customer, 'local', req, { incrementCount: true })

    const token = signToken({
      role: 'customer',
      sub: updated.customerId,
      exp: Date.now() + CUSTOMER_TOKEN_TTL_MS,
    })

    return res.json({
      ok: true,
      token,
      expiresInMs: CUSTOMER_TOKEN_TTL_MS,
      customer: sanitizeCustomer(updated),
    })
  } catch (err) {
    console.error('[customer:login] error:', err)
    return res.status(500).json({ ok: false, error: 'Unable to sign in right now.' })
  }
})

// ---------- Social OAuth Login (Google / Facebook) ----------

app.get('/api/customer/auth/providers', apiLimiter, (_req, res) => {
  return res.json({ ok: true, providers: getConfiguredOAuthProviders() })
})

app.get('/api/customer/auth/oauth/:provider/start', loginLimiter, (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase()
  if (!isSupportedOAuthProvider(provider)) {
    return res.status(404).json({ ok: false, error: 'Unsupported social login provider.' })
  }

  const configured = getConfiguredOAuthProviders()
  const frontendOrigin = resolveSafeFrontendOrigin(req.query?.origin, req)
  const redirectTo = sanitizeRedirectPath(req.query?.redirect)

  if (!configured[provider]) {
    const keys = getProviderEnvKeys(provider).join(' & ')
    const msg = `${getProviderLabel(provider)} login is not configured yet. Add ${keys} in your server / Vercel Environment Variables.`
    return res.redirect(`${frontendOrigin}/customer/login?oauth_error=${encodeURIComponent(msg)}`)
  }

  const redirectUri = `${resolveCallbackBase(req)}/api/customer/auth/oauth/${provider}/callback`
  const state = signToken({
    kind: 'oauth_state',
    provider,
    origin: frontendOrigin,
    redirectTo,
    nonce: crypto.randomBytes(12).toString('hex'),
    exp: Date.now() + 5 * 60 * 1000,
  })

  try {
    const authUrl = buildOAuthAuthUrl(provider, { redirectUri, state })
    return res.redirect(authUrl)
  } catch (err) {
    console.error(`[oauth:${provider}:start] error:`, err.message)
    return res.redirect(
      `${frontendOrigin}/customer/login?oauth_error=${encodeURIComponent('Could not start social sign-in.')}`
    )
  }
})

app.get('/api/customer/auth/oauth/:provider/callback', loginLimiter, async (req, res) => {
  const provider = String(req.params.provider || '').toLowerCase()
  const rawState = String(req.query?.state || '')
  const verifiedState = verifyToken(rawState)
  const fallbackOrigin = resolveCallbackBase(req)
  const frontendOrigin =
    verifiedState?.kind === 'oauth_state'
      ? resolveSafeFrontendOrigin(verifiedState.origin, req)
      : fallbackOrigin
  const redirectTo = sanitizeRedirectPath(verifiedState?.redirectTo)

  const fail = (message) =>
    res.redirect(`${frontendOrigin}/customer/login?oauth_error=${encodeURIComponent(message)}`)

  if (!isSupportedOAuthProvider(provider)) {
    return fail('Unsupported social login provider.')
  }
  if (req.query?.error) {
    const errText = String(req.query.error_description || req.query.error || 'Sign-in was cancelled.')
    return fail(`${getProviderLabel(provider)} sign-in cancelled: ${errText}`)
  }
  if (!verifiedState || verifiedState.kind !== 'oauth_state' || verifiedState.provider !== provider) {
    return fail('Your social login session expired or was invalid. Please try again.')
  }

  const code = String(req.query?.code || '')
  if (!code) {
    return fail(`Missing authorization code from ${getProviderLabel(provider)}.`)
  }

  const configured = getConfiguredOAuthProviders()
  if (!configured[provider]) {
    return fail(`${getProviderLabel(provider)} login is not configured on the server.`)
  }

  try {
    const redirectUri = `${resolveCallbackBase(req)}/api/customer/auth/oauth/${provider}/callback`
    const profile = await exchangeOAuthCodeAndFetchProfile(provider, { code, redirectUri })
    const idField = `${provider}Id`

    let customer = await findCustomerByProviderId(provider, profile.providerId)
    if (!customer && profile.email) {
      customer = await findCustomerByEmail(profile.email)
    }

    if (customer) {
      const updates = {
        [idField]: profile.providerId,
        lastLoginAt: new Date().toISOString(),
        lastLoginProvider: provider,
        loginCount: Number(customer.loginCount || 0) + 1,
      }
      if (!customer.profilePicture && profile.profilePicture) {
        updates.profilePicture = profile.profilePicture
      }
      if (!customer.socialUsername && profile.socialUsername) {
        updates.socialUsername = profile.socialUsername
      }
      if (!customer.email && profile.email) {
        updates.email = profile.email
      }
      if (!customer.fullName && profile.fullName) {
        updates.fullName = profile.fullName
      }
      const updated = await updateCustomerById(customer.customerId, updates)
      customer = await recordLoginEvent(updated || customer, provider, req, { incrementCount: false })
    } else {
      const created = await createCustomer({
        customerId: generateId('CUST'),
        fullName: profile.fullName || `${getProviderLabel(provider)} Customer`,
        mobile: '',
        email: profile.email || '',
        passwordHash: '',
        passwordSalt: '',
        authProvider: provider,
        lastLoginProvider: provider,
        loginCount: 1,
        googleId: provider === 'google' ? profile.providerId : '',
        facebookId: provider === 'facebook' ? profile.providerId : '',
        socialUsername: profile.socialUsername || '',
        profilePicture: profile.profilePicture || '',
        deliveryAddress: '',
        city: 'Peravurani',
        district: 'Thanjavur',
        state: 'Tamil Nadu',
        pincode: '',
      })
      customer = await recordLoginEvent(created, provider, req, { incrementCount: false })
    }

    const token = signToken({
      role: 'customer',
      sub: customer.customerId,
      exp: Date.now() + CUSTOMER_TOKEN_TTL_MS,
    })

    // Deliver token via URL fragment (#) so it is never sent in HTTP Referer headers or server logs
    return res.redirect(
      `${frontendOrigin}/customer/login#oauth_token=${encodeURIComponent(token)}&provider=${encodeURIComponent(provider)}&redirect=${encodeURIComponent(redirectTo)}`
    )
  } catch (err) {
    console.error(`[oauth:${provider}:callback] error:`, err)
    return fail(`${getProviderLabel(provider)} login failed: ${err.message}`)
  }
})

// ---------- Protected Admin Customer & Login Log APIs ----------

app.get('/api/admin/customers', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const providerFilter = String(req.query?.provider || 'all').trim().toLowerCase()
    const query = String(req.query?.search || '').trim().toLowerCase()
    const allCustomers = await listAllCustomers()

    const summary = {
      total: allCustomers.length,
      google: allCustomers.filter((c) => c.authProvider === 'google' || c.googleId).length,
      facebook: allCustomers.filter((c) => c.authProvider === 'facebook' || c.facebookId).length,
      local: allCustomers.filter((c) => (c.authProvider || 'local') === 'local').length,
    }

    const filtered = allCustomers
      .filter((c) => {
        if (providerFilter && providerFilter !== 'all') {
          const matchesProvider =
            (c.authProvider || 'local') === providerFilter ||
            c.lastLoginProvider === providerFilter ||
            (providerFilter === 'google' && Boolean(c.googleId)) ||
            (providerFilter === 'facebook' && Boolean(c.facebookId))
          if (!matchesProvider) return false
        }
        if (query) {
          const haystack = [
            c.customerId,
            c.fullName,
            c.email,
            c.mobile,
            c.socialUsername,
            c.city,
          ]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
          if (!haystack.includes(query)) return false
        }
        return true
      })
      .map((c) => ({
        ...sanitizeCustomer(c),
        linkedProviders: [
          c.passwordHash ? 'local' : null,
          c.googleId ? 'google' : null,
          c.facebookId ? 'facebook' : null,
        ].filter(Boolean),
      }))

    return res.json({
      ok: true,
      customers: filtered,
      summary,
      oauthProviders: getConfiguredOAuthProviders(),
    })
  } catch (err) {
    console.error('[admin:customers] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load customers.' })
  }
})

app.get('/api/admin/login-logs', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const provider = String(req.query?.provider || 'all').trim().toLowerCase()
    const customerId = String(req.query?.customerId || '').trim()
    const query = String(req.query?.search || '').trim().toLowerCase()
    const limit = Number(req.query?.limit || 250)

    const logs = await listLoginLogs({ provider, customerId, limit })
    const filtered = query
      ? logs.filter((log) =>
          [log.logId, log.customerId, log.fullName, log.email, log.mobile, log.socialUsername, log.provider]
            .filter(Boolean)
            .join(' ')
            .toLowerCase()
            .includes(query)
        )
      : logs

    return res.json({ ok: true, logs: filtered })
  } catch (err) {
    console.error('[admin:login-logs] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load login history.' })
  }
})

app.get('/api/customer/auth/me', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const customer = await findCustomerById(req.customer.sub)
    if (!customer) {
      return res.status(404).json({ ok: false, error: 'Customer account not found.' })
    }
    return res.json({ ok: true, customer: sanitizeCustomer(customer) })
  } catch (err) {
    console.error('[customer:me] error:', err)
    return res.status(500).json({ ok: false, error: 'Could not load account details.' })
  }
})

// ---------- Protected Customer Dashboard APIs ----------
// Customer identity ALWAYS comes from req.customer.sub (verified token).

app.get('/api/customer/profile', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const customer = await findCustomerById(req.customer.sub)
    if (!customer) {
      return res.status(404).json({ ok: false, error: 'Customer profile not found.' })
    }
    return res.json({ ok: true, profile: sanitizeCustomer(customer) })
  } catch (err) {
    console.error('[customer:profile:get] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load profile.' })
  }
})

app.put('/api/customer/profile', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const customerId = req.customer.sub
    const current = await findCustomerById(customerId)
    if (!current) {
      return res.status(404).json({ ok: false, error: 'Customer profile not found.' })
    }

    const fullName = String(req.body?.fullName ?? current.fullName).trim()
    const rawMobile = req.body?.mobile !== undefined ? String(req.body.mobile || '').trim() : String(current.mobile || '').trim()
    const mobile = rawMobile ? normalizeMobile(rawMobile) : ''
    const email = String(req.body?.email ?? current.email).trim().toLowerCase()
    const deliveryAddress = String(req.body?.deliveryAddress ?? current.deliveryAddress).trim()
    const city = String(req.body?.city ?? current.city).trim()
    const district = String(req.body?.district ?? current.district).trim()
    const state = String(req.body?.state ?? current.state).trim()
    const pincode = String(req.body?.pincode ?? current.pincode).trim()
    const profilePicture =
      req.body?.profilePicture !== undefined ? String(req.body.profilePicture || '') : current.profilePicture

    if (fullName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Full name must be at least 2 characters.' })
    }
    if (mobile && !isValidIndianMobile(mobile)) {
      return res.status(400).json({ ok: false, error: 'Enter a valid 10-digit Indian mobile number.' })
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Enter a valid email address.' })
    }
    if (pincode && !/^\d{6}$/.test(pincode)) {
      return res.status(400).json({ ok: false, error: 'Pincode must be a 6-digit number.' })
    }
    if (profilePicture && profilePicture.length > 1_200_000) {
      return res.status(400).json({ ok: false, error: 'Profile image is too large. Please upload a smaller image.' })
    }
    if (
      profilePicture &&
      !profilePicture.startsWith('data:image/') &&
      !profilePicture.startsWith('https://') &&
      !profilePicture.startsWith('http://')
    ) {
      return res.status(400).json({ ok: false, error: 'Invalid profile picture format.' })
    }

    if (mobile && mobile !== current.mobile) {
      const taken = await findCustomerByMobile(mobile)
      if (taken && taken.customerId !== customerId) {
        return res.status(409).json({ ok: false, error: 'That mobile number is already linked to another account.' })
      }
    }
    if (email && email !== (current.email || '').toLowerCase()) {
      const takenEmail = await findCustomerByEmail(email)
      if (takenEmail && takenEmail.customerId !== customerId) {
        return res.status(409).json({ ok: false, error: 'That email address is already linked to another account.' })
      }
    }

    const updated = await updateCustomerById(customerId, {
      fullName,
      mobile,
      email,
      profilePicture,
      deliveryAddress,
      city,
      district,
      state,
      pincode,
    })

    return res.json({ ok: true, profile: sanitizeCustomer(updated) })
  } catch (err) {
    console.error('[customer:profile:put] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to save profile changes.' })
  }
})

app.get('/api/customer/orders', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const customerId = req.customer.sub
    const { status = 'all', search = '' } = req.query || {}
    const query = String(search || '').trim().toLowerCase()

    const allOrders = await listOrdersByCustomerId(customerId)
    const filtered = allOrders.filter((order) => {
      if (!matchesOrderFilter(order, status)) return false
      if (query && !String(order.orderId || '').toLowerCase().includes(query)) return false
      return true
    })

    return res.json({
      ok: true,
      orders: filtered.map(sanitizeOrder),
      totalCount: allOrders.length,
    })
  } catch (err) {
    console.error('[customer:orders:list] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load orders.' })
  }
})

app.post('/api/customer/orders', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const customerId = req.customer.sub
    const customer = await findCustomerById(customerId)
    if (!customer) {
      return res.status(404).json({ ok: false, error: 'Customer account not found.' })
    }

    const rawItems = Array.isArray(req.body?.items) ? req.body.items : []
    if (rawItems.length === 0) {
      return res.status(400).json({ ok: false, error: 'At least one meat cut is required.' })
    }

    const items = rawItems.map((item) => {
      const quantity = Math.max(0.1, Number(item.quantity) || 0)
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0)
      const lineTotal = Math.round(quantity * unitPrice)
      return {
        productId: String(item.productId || 'custom-cut'),
        name: String(item.name || 'Fresh Mutton Cut').trim(),
        image: String(item.image || ''),
        quantity,
        unit: String(item.unit || 'Kg'),
        unitPrice,
        lineTotal,
      }
    })

    const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0)
    const totalQuantityKg = Number(
      items
        .filter((i) => i.unit.toLowerCase() === 'kg')
        .reduce((sum, i) => sum + i.quantity, 0)
        .toFixed(2)
    )

    const orderId = String(req.body?.reference || generateId('BMS')).trim()
    const now = new Date().toISOString()
    const addressParts = [
      customer.deliveryAddress,
      customer.city,
      customer.district,
      customer.state,
      customer.pincode,
    ].filter(Boolean)
    const fallbackAddress = addressParts.length
      ? addressParts.join(', ')
      : 'Store Pickup — Sethu Road, Anna Nagar, Peravurani'

    const order = await createOrder({
      orderId,
      customerId,
      customerName: customer.fullName,
      mobile: customer.mobile,
      email: String(req.body?.email || customer.email || '').trim().toLowerCase(),
      items,
      totalQuantityKg,
      totalSummaryText: String(req.body?.totalSummaryText || `${totalQuantityKg} Kg`),
      totalAmount,
      paymentMethod: String(req.body?.paymentMethod || 'Cash on Delivery / Pickup'),
      paymentStatus: 'Pending',
      deliveryAddress: String(req.body?.deliveryAddress || fallbackAddress).trim(),
      preferredDate: String(req.body?.preferredDate || ''),
      preferredTime: String(req.body?.preferredTime || ''),
      instructions: String(req.body?.instructions || '').trim(),
      status: 'Order Placed',
      cancelReason: '',
      statusHistory: [
        {
          status: 'Order Placed',
          note: 'Your fresh mutton booking request has been placed.',
          timestamp: now,
        },
      ],
      orderDate: now,
    })

    return res.status(201).json({ ok: true, order: sanitizeOrder(order) })
  } catch (err) {
    console.error('[customer:orders:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to save order to your account.' })
  }
})

app.get('/api/customer/orders/:orderId', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const order = await findOrderByIdForCustomer(req.params.orderId, req.customer.sub)
    if (!order) {
      return res.status(404).json({ ok: false, error: 'Order not found.' })
    }
    return res.json({ ok: true, order: sanitizeOrder(order) })
  } catch (err) {
    console.error('[customer:orders:detail] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load order details.' })
  }
})

app.put('/api/customer/orders/:orderId/cancel', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const customerId = req.customer.sub
    const order = await findOrderByIdForCustomer(req.params.orderId, customerId)
    if (!order) {
      return res.status(404).json({ ok: false, error: 'Order not found.' })
    }
    if (!CANCELLABLE_STATUSES.has(order.status)) {
      return res.status(400).json({
        ok: false,
        error: `Orders in "${order.status}" status can no longer be cancelled online. Please contact our shop directly.`,
      })
    }

    const cancelReason = String(req.body?.reason || 'Cancelled by customer').trim().slice(0, 300)
    const now = new Date().toISOString()
    const history = Array.isArray(order.statusHistory) ? [...order.statusHistory] : []
    history.push({
      status: 'Cancelled',
      note: cancelReason,
      timestamp: now,
    })

    const updated = await updateOrderForCustomer(req.params.orderId, customerId, {
      status: 'Cancelled',
      cancelReason,
      statusHistory: history,
    })

    return res.json({ ok: true, order: sanitizeOrder(updated) })
  } catch (err) {
    console.error('[customer:orders:cancel] error:', err)
    return res.status(500).json({ ok: false, error: 'Could not cancel order.' })
  }
})

app.get('/api/customer/support', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const tickets = await listSupportTicketsByCustomerId(req.customer.sub)
    return res.json({ ok: true, tickets })
  } catch (err) {
    console.error('[customer:support:list] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load support requests.' })
  }
})

app.post('/api/customer/support', apiLimiter, requireCustomerAuth, async (req, res) => {
  try {
    const customerId = req.customer.sub
    const customer = await findCustomerById(customerId)
    const customerName = String(req.body?.customerName || customer?.fullName || '').trim()
    const mobile = normalizeMobile(req.body?.mobile || customer?.mobile || '')
    const orderId = String(req.body?.orderId || '').trim().slice(0, 60)
    const issueCategory = String(req.body?.issueCategory || '').trim()
    const message = String(req.body?.message || '').trim()

    if (customerName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Customer name is required.' })
    }
    if (!isValidIndianMobile(mobile)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' })
    }
    if (!ALLOWED_SUPPORT_CATEGORIES.has(issueCategory)) {
      return res.status(400).json({ ok: false, error: 'Please choose a valid issue category.' })
    }
    if (message.length < 10) {
      return res.status(400).json({ ok: false, error: 'Please describe your issue in at least 10 characters.' })
    }

    const ticket = await createSupportTicket({
      ticketId: generateId('SUP'),
      customerId,
      customerName,
      mobile,
      orderId,
      issueCategory,
      message,
    })

    // Fire optional SMTP notification without blocking ticket creation
    sendSupportTicketEmail(ticket).catch((mailErr) => {
      console.warn(`[support:email] skipped/failed for ${ticket.ticketId}:`, mailErr.message)
    })

    return res.status(201).json({ ok: true, ticket })
  } catch (err) {
    console.error('[customer:support:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Could not submit support request.' })
  }
})

// ---------- Public Catalog, Guest Bookings & Contact APIs ----------

function isValidImageValue(value) {
  if (!value) return true
  const s = String(value).trim()
  if (s.length > 1_600_000) return false
  return (
    s.startsWith('data:image/') ||
    s.startsWith('https://') ||
    s.startsWith('http://') ||
    s.startsWith('/')
  )
}

function makeSlugId(prefix, label) {
  const slug = String(label || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40)
  return `${slug || prefix}-${crypto.randomBytes(2).toString('hex')}`
}

function sanitizeProduct(p) {
  return {
    id: p.id,
    name: p.name || '',
    tamilName: p.tamilName || '',
    category: p.category || 'Prime Cuts',
    shortDescription: p.shortDescription || '',
    unit: p.unit || 'Kg',
    allowedUnits: Array.isArray(p.allowedUnits) && p.allowedUnits.length ? p.allowedUnits : [p.unit || 'Kg'],
    minQty: Number(p.minQty || (p.unit === 'Kg' ? 0.5 : 1)),
    step: Number(p.step || (p.unit === 'Kg' ? 0.5 : 1)),
    pricePerUnit: Number(p.pricePerUnit || 0),
    priceByUnit: p.priceByUnit && typeof p.priceByUnit === 'object' ? p.priceByUnit : { [p.unit || 'Kg']: Number(p.pricePerUnit || 0) },
    image: p.image || '',
    imageKey: p.imageKey || '',
    featuredOnHome: p.featuredOnHome !== false,
    available: p.available !== false,
    tag: p.tag || '',
    isPlaceholderImage: Boolean(p.isPlaceholderImage),
    sortOrder: typeof p.sortOrder === 'number' ? p.sortOrder : 0,
  }
}

function sanitizeGalleryItem(g) {
  return {
    id: g.id,
    title: g.title || '',
    category: g.category || 'Fresh Mutton',
    caption: g.caption || '',
    image: g.image || '',
    imageKey: g.imageKey || '',
    sortOrder: typeof g.sortOrder === 'number' ? g.sortOrder : 0,
  }
}

function sanitizeNutritionItem(n) {
  return {
    id: n.id,
    name: n.name || '',
    category: n.category || 'Muscle Cut',
    image: n.image || '',
    imageKey: n.imageKey || '',
    servingBasis: n.servingBasis || 'Per 100g, raw edible portion',
    dataQuality: n.dataQuality || 'Approximate reference estimate',
    overview: n.overview || '',
    metrics: n.metrics && typeof n.metrics === 'object' ? n.metrics : {},
    proteinInfo: n.proteinInfo || '',
    fatInfo: n.fatInfo || '',
    vitaminsAndMinerals: Array.isArray(n.vitaminsAndMinerals) ? n.vitaminsAndMinerals : [],
    benefits: n.benefits || '',
    balancedDietNote: n.balancedDietNote || '',
    sortOrder: typeof n.sortOrder === 'number' ? n.sortOrder : 0,
  }
}

function sanitizeAdminOrder(order) {
  if (!order) return null
  const estimated = Number(order.estimatedTotal ?? order.totalAmount ?? 0)
  return {
    orderId: order.orderId,
    reference: order.orderId,
    customerId: order.customerId || '',
    customerName: order.customerName || '',
    mobile: order.mobile || '',
    whatsappNumber: order.whatsappNumber || '',
    email: order.email || '',
    source: order.source || 'Online Booking',
    items: Array.isArray(order.items) ? order.items : [],
    totalQuantityKg: Number(order.totalQuantityKg || 0),
    totalSummaryText: order.totalSummaryText || '',
    estimatedTotal: estimated,
    confirmedTotal: order.confirmedTotal != null ? Number(order.confirmedTotal) : null,
    totalAmount: Number(order.confirmedTotal ?? order.totalAmount ?? estimated),
    paymentMethod: order.paymentMethod || 'Cash on Delivery / Pickup',
    paymentStatus: order.paymentStatus || 'Pending',
    deliveryAddress: order.deliveryAddress || '',
    preferredDate: order.preferredDate || '',
    preferredTime: order.preferredTime || '',
    instructions: order.instructions || '',
    shopNote: order.shopNote || '',
    status: order.status || 'Pending Shop Confirmation',
    cancelReason: order.cancelReason || '',
    confirmedAt: order.confirmedAt || '',
    emailNotifiedAt: order.emailNotifiedAt || '',
    emailNotifiedStatus: order.emailNotifiedStatus || '',
    statusHistory: Array.isArray(order.statusHistory) ? order.statusHistory : [],
    createdAt: order.orderDate || order.createdAt || new Date().toISOString(),
    updatedAt: order.updatedAt || order.orderDate || order.createdAt || null,
  }
}

const ALLOWED_ADMIN_ORDER_STATUSES = new Set([
  'Pending Shop Confirmation',
  'Confirmed',
  'Ready for Pickup',
  'Completed',
  'Order Placed',
  'Order Confirmed',
  'Preparing Your Order',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
])

app.get('/api/catalog', apiLimiter, async (_req, res) => {
  try {
    const [products, galleryItems, nutritionItems] = await Promise.all([
      listProducts(),
      listGalleryItems(),
      listNutritionItems(),
    ])
    return res.json({
      ok: true,
      products: products.map(sanitizeProduct),
      galleryItems: galleryItems.map(sanitizeGalleryItem),
      nutritionItems: nutritionItems.map(sanitizeNutritionItem),
    })
  } catch (err) {
    console.error('[catalog:get] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load catalog.' })
  }
})

app.post('/api/orders', bookingEmailLimiter, async (req, res) => {
  try {
    const verified = verifyToken(extractBearerToken(req))
    const customerId = verified?.role === 'customer' && verified.sub ? verified.sub : ''

    const customerName = String(req.body?.customerName || '').trim()
    const mobile = normalizeMobile(req.body?.mobile)
    const whatsappNumber = String(req.body?.whatsappNumber || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : []

    if (customerName.length < 2) {
      return res.status(400).json({ ok: false, error: 'Customer name is required.' })
    }
    if (!isValidIndianMobile(mobile)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid 10-digit mobile number.' })
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' })
    }
    if (rawItems.length === 0) {
      return res.status(400).json({ ok: false, error: 'At least one meat cut is required.' })
    }

    const items = rawItems.map((item) => {
      const quantity = Math.max(0.1, Number(item.quantity) || 0)
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0)
      const lineTotal = Math.round(quantity * unitPrice)
      return {
        productId: String(item.productId || 'custom-cut'),
        name: String(item.name || 'Fresh Mutton Cut').trim(),
        image:
          typeof item.image === 'string' && !item.image.startsWith('data:') ? item.image.slice(0, 500) : '',
        quantity,
        unit: String(item.unit || 'Kg'),
        unitPrice,
        lineTotal,
      }
    })

    const computedTotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
    const totalQuantityKg = Number(
      items
        .filter((i) => i.unit.toLowerCase() === 'kg')
        .reduce((sum, i) => sum + i.quantity, 0)
        .toFixed(2)
    )
    const orderId = String(req.body?.reference || generateId('BMS')).trim()
    const now = new Date().toISOString()

    const created = await createOrder({
      orderId,
      customerId,
      customerName,
      mobile,
      whatsappNumber,
      email,
      source: 'Online Booking',
      items,
      totalQuantityKg,
      totalSummaryText: String(req.body?.totalSummaryText || `${totalQuantityKg} Kg`),
      totalAmount: computedTotal,
      estimatedTotal: computedTotal,
      confirmedTotal: null,
      paymentMethod: String(req.body?.paymentMethod || 'Cash on Delivery / Pickup'),
      paymentStatus: 'Pending',
      deliveryAddress: String(req.body?.deliveryAddress || 'Store Pickup — Sethu Road, Anna Nagar, Peravurani').trim(),
      preferredDate: String(req.body?.preferredDate || ''),
      preferredTime: String(req.body?.preferredTime || ''),
      instructions: String(req.body?.instructions || '').trim(),
      shopNote: '',
      status: 'Pending Shop Confirmation',
      cancelReason: '',
      confirmedAt: '',
      emailNotifiedAt: '',
      emailNotifiedStatus: '',
      statusHistory: [
        {
          status: 'Order Placed',
          note: 'Your fresh mutton booking request has been placed.',
          timestamp: now,
        },
      ],
      orderDate: now,
    })

    return res.status(201).json({ ok: true, order: sanitizeAdminOrder(created) })
  } catch (err) {
    console.error('[orders:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to save booking request.' })
  }
})

app.post('/api/contact', bookingEmailLimiter, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim()
    const mobile = String(req.body?.mobile || '').trim()
    const email = String(req.body?.email || '').trim().toLowerCase()
    const subject = String(req.body?.subject || '').trim()
    const message = String(req.body?.message || '').trim()

    if (name.length < 2 || message.length < 5) {
      return res.status(400).json({ ok: false, error: 'Please enter your name and message.' })
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Please enter a valid email address.' })
    }

    const inquiry = await createContactInquiry({
      id: generateId('INQ'),
      name,
      mobile,
      email,
      subject,
      message,
    })

    return res.status(201).json({ ok: true, inquiry })
  } catch (err) {
    console.error('[contact:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to save inquiry.' })
  }
})

// ---------- Protected Admin Catalog, Orders & Inquiries APIs ----------

app.post('/api/admin/products', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim()
    const pricePerUnit = Number(req.body?.pricePerUnit)
    const image = String(req.body?.image || '').trim()
    if (!name || Number.isNaN(pricePerUnit) || pricePerUnit <= 0) {
      return res.status(400).json({ ok: false, error: 'Enter a valid product name and price > 0.' })
    }
    if (!isValidImageValue(image)) {
      return res.status(400).json({ ok: false, error: 'Invalid or oversized product image.' })
    }
    const unit = String(req.body?.unit || 'Kg').trim()
    const allowedUnits =
      Array.isArray(req.body?.allowedUnits) && req.body.allowedUnits.length
        ? req.body.allowedUnits
        : [unit]
    const created = await createProduct({
      id: makeSlugId('cut', name),
      name,
      tamilName: String(req.body?.tamilName || '').trim(),
      category: String(req.body?.category || 'Prime Cuts').trim(),
      shortDescription: String(req.body?.shortDescription || '').trim(),
      unit,
      allowedUnits,
      minQty: Number(req.body?.minQty ?? (unit === 'Kg' ? 0.5 : 1)),
      step: Number(req.body?.step ?? (unit === 'Kg' ? 0.5 : 1)),
      pricePerUnit,
      priceByUnit:
        req.body?.priceByUnit && typeof req.body.priceByUnit === 'object'
          ? req.body.priceByUnit
          : { [unit]: pricePerUnit },
      image,
      imageKey: String(req.body?.imageKey || 'goat-meat').trim(),
      featuredOnHome: req.body?.featuredOnHome !== false,
      available: req.body?.available !== false,
      tag: String(req.body?.tag || '').trim(),
      isPlaceholderImage: Boolean(req.body?.isPlaceholderImage),
    })
    return res.status(201).json({ ok: true, product: sanitizeProduct(created) })
  } catch (err) {
    console.error('[admin:products:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to create product.' })
  }
})

app.put('/api/admin/products/:id', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const patch = {}
    const fields = [
      'name',
      'tamilName',
      'category',
      'shortDescription',
      'unit',
      'allowedUnits',
      'minQty',
      'step',
      'pricePerUnit',
      'priceByUnit',
      'image',
      'imageKey',
      'featuredOnHome',
      'available',
      'tag',
      'isPlaceholderImage',
    ]
    for (const key of fields) {
      if (req.body?.[key] !== undefined) patch[key] = req.body[key]
    }
    if (patch.pricePerUnit !== undefined) {
      const price = Number(patch.pricePerUnit)
      if (Number.isNaN(price) || price <= 0) {
        return res.status(400).json({ ok: false, error: 'Price must be greater than 0.' })
      }
      patch.pricePerUnit = price
    }
    if (patch.image !== undefined && !isValidImageValue(patch.image)) {
      return res.status(400).json({ ok: false, error: 'Invalid or oversized product image.' })
    }
    const updated = await updateProductById(req.params.id, patch)
    if (!updated) {
      return res.status(404).json({ ok: false, error: 'Product not found.' })
    }
    return res.json({ ok: true, product: sanitizeProduct(updated) })
  } catch (err) {
    console.error('[admin:products:update] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to update product.' })
  }
})

app.delete('/api/admin/products/:id', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const removed = await deleteProductById(req.params.id)
    if (!removed) return res.status(404).json({ ok: false, error: 'Product not found.' })
    return res.json({ ok: true })
  } catch (err) {
    console.error('[admin:products:delete] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to delete product.' })
  }
})

app.post('/api/admin/gallery', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const title = String(req.body?.title || '').trim()
    const image = String(req.body?.image || '').trim()
    if (!title) return res.status(400).json({ ok: false, error: 'Gallery title is required.' })
    if (!isValidImageValue(image)) {
      return res.status(400).json({ ok: false, error: 'Invalid or oversized gallery image.' })
    }
    const created = await createGalleryItem({
      id: `gal-${Date.now()}-${crypto.randomBytes(2).toString('hex')}`,
      title,
      category: String(req.body?.category || 'Fresh Mutton').trim(),
      caption: String(req.body?.caption || '').trim(),
      image,
      imageKey: String(req.body?.imageKey || 'shop-interior').trim(),
    })
    return res.status(201).json({ ok: true, item: sanitizeGalleryItem(created) })
  } catch (err) {
    console.error('[admin:gallery:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to create gallery item.' })
  }
})

app.put('/api/admin/gallery/:id', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const patch = {}
    for (const key of ['title', 'category', 'caption', 'image', 'imageKey']) {
      if (req.body?.[key] !== undefined) patch[key] = req.body[key]
    }
    if (patch.image !== undefined && !isValidImageValue(patch.image)) {
      return res.status(400).json({ ok: false, error: 'Invalid or oversized gallery image.' })
    }
    const updated = await updateGalleryItemById(req.params.id, patch)
    if (!updated) return res.status(404).json({ ok: false, error: 'Gallery item not found.' })
    return res.json({ ok: true, item: sanitizeGalleryItem(updated) })
  } catch (err) {
    console.error('[admin:gallery:update] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to update gallery item.' })
  }
})

app.delete('/api/admin/gallery/:id', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const removed = await deleteGalleryItemById(req.params.id)
    if (!removed) return res.status(404).json({ ok: false, error: 'Gallery item not found.' })
    return res.json({ ok: true })
  } catch (err) {
    console.error('[admin:gallery:delete] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to delete gallery item.' })
  }
})

app.post('/api/admin/nutrition', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const name = String(req.body?.name || '').trim()
    const image = String(req.body?.image || '').trim()
    if (!name) return res.status(400).json({ ok: false, error: 'Nutrition guide name is required.' })
    if (!isValidImageValue(image)) {
      return res.status(400).json({ ok: false, error: 'Invalid or oversized image.' })
    }
    const created = await createNutritionItem({
      id: makeSlugId('nutrition', name),
      name,
      category: String(req.body?.category || 'Muscle Cut').trim(),
      image,
      imageKey: String(req.body?.imageKey || 'goat-meat').trim(),
      servingBasis: String(req.body?.servingBasis || 'Per 100g, raw edible portion').trim(),
      dataQuality: String(req.body?.dataQuality || 'Approximate reference estimate').trim(),
      overview: String(req.body?.overview || '').trim(),
      metrics: req.body?.metrics && typeof req.body.metrics === 'object' ? req.body.metrics : {},
      proteinInfo: String(req.body?.proteinInfo || '').trim(),
      fatInfo: String(req.body?.fatInfo || '').trim(),
      vitaminsAndMinerals: Array.isArray(req.body?.vitaminsAndMinerals)
        ? req.body.vitaminsAndMinerals
        : [],
      benefits: String(req.body?.benefits || '').trim(),
      balancedDietNote: String(req.body?.balancedDietNote || '').trim(),
    })
    return res.status(201).json({ ok: true, item: sanitizeNutritionItem(created) })
  } catch (err) {
    console.error('[admin:nutrition:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to create nutrition item.' })
  }
})

app.put('/api/admin/nutrition/:id', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const patch = {}
    const fields = [
      'name',
      'category',
      'image',
      'imageKey',
      'servingBasis',
      'dataQuality',
      'overview',
      'metrics',
      'proteinInfo',
      'fatInfo',
      'vitaminsAndMinerals',
      'benefits',
      'balancedDietNote',
    ]
    for (const key of fields) {
      if (req.body?.[key] !== undefined) patch[key] = req.body[key]
    }
    if (patch.image !== undefined && !isValidImageValue(patch.image)) {
      return res.status(400).json({ ok: false, error: 'Invalid or oversized image.' })
    }
    const updated = await updateNutritionItemById(req.params.id, patch)
    if (!updated) return res.status(404).json({ ok: false, error: 'Nutrition item not found.' })
    return res.json({ ok: true, item: sanitizeNutritionItem(updated) })
  } catch (err) {
    console.error('[admin:nutrition:update] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to update nutrition item.' })
  }
})

app.delete('/api/admin/nutrition/:id', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const removed = await deleteNutritionItemById(req.params.id)
    if (!removed) return res.status(404).json({ ok: false, error: 'Nutrition item not found.' })
    return res.json({ ok: true })
  } catch (err) {
    console.error('[admin:nutrition:delete] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to delete nutrition item.' })
  }
})

app.post('/api/admin/catalog/reset', apiLimiter, requireAdminAuth, async (_req, res) => {
  try {
    const result = await resetCatalogDefaults()
    return res.json({
      ok: true,
      products: result.products.map(sanitizeProduct),
      galleryItems: result.galleryItems.map(sanitizeGalleryItem),
      nutritionItems: result.nutritionItems.map(sanitizeNutritionItem),
    })
  } catch (err) {
    console.error('[admin:catalog:reset] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to reset catalog defaults.' })
  }
})

app.get('/api/admin/orders', apiLimiter, requireAdminAuth, async (_req, res) => {
  try {
    const orders = await listAllOrders()
    return res.json({ ok: true, orders: orders.map(sanitizeAdminOrder) })
  } catch (err) {
    console.error('[admin:orders:list] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load orders.' })
  }
})

app.post('/api/admin/orders', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const customerName = String(req.body?.customerName || '').trim()
    const mobile = normalizeMobile(req.body?.mobile)
    const email = String(req.body?.email || '').trim().toLowerCase()
    const rawItems = Array.isArray(req.body?.items) ? req.body.items : []
    if (!customerName || !isValidIndianMobile(mobile) || rawItems.length === 0) {
      return res.status(400).json({ ok: false, error: 'Enter valid customer name, 10-digit mobile, and items.' })
    }
    if (email && !isValidEmail(email)) {
      return res.status(400).json({ ok: false, error: 'Enter a valid email address.' })
    }
    const items = rawItems.map((item) => {
      const quantity = Math.max(0.1, Number(item.quantity) || 0)
      const unitPrice = Math.max(0, Number(item.unitPrice) || 0)
      return {
        productId: String(item.productId || 'custom-cut'),
        name: String(item.name || 'Fresh Mutton Cut').trim(),
        image: '',
        quantity,
        unit: String(item.unit || 'Kg'),
        unitPrice,
        lineTotal: Math.round(quantity * unitPrice),
      }
    })
    const estimatedTotal = items.reduce((sum, i) => sum + i.lineTotal, 0)
    const confirmedTotal =
      req.body?.confirmedTotal != null ? Number(req.body.confirmedTotal) : estimatedTotal
    const status = ALLOWED_ADMIN_ORDER_STATUSES.has(req.body?.status)
      ? req.body.status
      : 'Confirmed'
    const now = new Date().toISOString()

    const created = await createOrder({
      orderId: String(req.body?.reference || generateId('BMS')).trim(),
      customerId: '',
      customerName,
      mobile,
      whatsappNumber: String(req.body?.whatsappNumber || mobile).trim(),
      email,
      source: String(req.body?.source || 'Manual / Phone Order'),
      items,
      totalQuantityKg: Number(
        items
          .filter((i) => i.unit.toLowerCase() === 'kg')
          .reduce((sum, i) => sum + i.quantity, 0)
          .toFixed(2)
      ),
      totalSummaryText: String(req.body?.totalSummaryText || ''),
      totalAmount: confirmedTotal,
      estimatedTotal,
      confirmedTotal,
      paymentMethod: 'Cash on Delivery / Pickup',
      paymentStatus: 'Pending',
      deliveryAddress: 'Store Pickup — Sethu Road, Anna Nagar, Peravurani',
      preferredDate: String(req.body?.preferredDate || ''),
      preferredTime: String(req.body?.preferredTime || ''),
      instructions: String(req.body?.instructions || '').trim(),
      shopNote: String(req.body?.shopNote || '').trim(),
      status,
      confirmedAt: status === 'Confirmed' ? now : '',
      statusHistory: [{ status, note: 'Recorded via Admin Panel.', timestamp: now }],
      orderDate: now,
    })

    return res.status(201).json({ ok: true, order: sanitizeAdminOrder(created) })
  } catch (err) {
    console.error('[admin:orders:create] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to create order.' })
  }
})

app.put('/api/admin/orders/:orderId', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const existing = await findOrderById(req.params.orderId)
    if (!existing) return res.status(404).json({ ok: false, error: 'Order not found.' })

    const patch = {}
    if (req.body?.status !== undefined) {
      if (!ALLOWED_ADMIN_ORDER_STATUSES.has(req.body.status)) {
        return res.status(400).json({ ok: false, error: 'Invalid order status.' })
      }
      patch.status = req.body.status
      if (req.body.status !== existing.status) {
        const history = Array.isArray(existing.statusHistory) ? [...existing.statusHistory] : []
        history.push({
          status: req.body.status,
          note: String(req.body?.shopNote || `Status updated to ${req.body.status}`).trim(),
          timestamp: new Date().toISOString(),
        })
        patch.statusHistory = history
      }
    }
    if (req.body?.confirmedTotal !== undefined) {
      patch.confirmedTotal = req.body.confirmedTotal === null ? null : Number(req.body.confirmedTotal)
      if (patch.confirmedTotal !== null) patch.totalAmount = patch.confirmedTotal
    }
    for (const key of ['shopNote', 'email', 'confirmedAt', 'emailNotifiedAt', 'emailNotifiedStatus']) {
      if (req.body?.[key] !== undefined) patch[key] = String(req.body[key] || '').trim()
    }
    const updated = await updateOrderById(req.params.orderId, patch)
    return res.json({ ok: true, order: sanitizeAdminOrder(updated) })
  } catch (err) {
    console.error('[admin:orders:update] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to update order.' })
  }
})

app.delete('/api/admin/orders/:orderId', apiLimiter, requireAdminAuth, async (req, res) => {
  try {
    const removed = await deleteOrderById(req.params.orderId)
    if (!removed) return res.status(404).json({ ok: false, error: 'Order not found.' })
    return res.json({ ok: true })
  } catch (err) {
    console.error('[admin:orders:delete] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to delete order.' })
  }
})

app.get('/api/admin/inquiries', apiLimiter, requireAdminAuth, async (_req, res) => {
  try {
    const inquiries = await listContactInquiries()
    return res.json({ ok: true, inquiries })
  } catch (err) {
    console.error('[admin:inquiries:list] error:', err)
    return res.status(500).json({ ok: false, error: 'Failed to load inquiries.' })
  }
})

// ---------- JSON Error Handler ----------

app.use((err, _req, res, _next) => {
  const status = Number(err?.statusCode || err?.status) || 500
  if (status >= 500) {
    console.error('[server:error]', err)
  }
  if (res.headersSent) return
  return res.status(status).json({
    ok: false,
    error: status >= 500 ? 'Internal server error.' : err?.message || 'Request failed.',
  })
})

// ---------- Startup ----------

async function start() {
  await initDataStore()
  app.listen(PORT, () => {
    console.log(`BISMI server listening on http://localhost:${PORT}`)
    console.log(`  Database mode: ${getDbMode()}`)
    console.log(`  Email configured: ${isEmailConfigured()}`)
  })
}

if (!process.env.VERCEL) {
  start().catch((err) => {
    console.error('Failed to start BISMI server:', err)
    process.exit(1)
  })
}

export default app
