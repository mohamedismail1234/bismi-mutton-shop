import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import mongoose from 'mongoose'
import { CustomerModel, LoginLogModel, OrderModel, SupportTicketModel } from './models.js'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_DIR = process.env.VERCEL ? '/tmp/bismi-data' : path.join(__dirname, 'data')
const DB_FILE = path.join(DATA_DIR, 'db.json')

let dbMode = 'json'
let writeQueue = Promise.resolve()
let initPromise = null

function createEmptyDb() {
  return {
    customers: [],
    loginLogs: [],
    orders: [],
    supportTickets: [],
  }
}

export function getDbMode() {
  return dbMode
}

async function migrateCustomerIndexes() {
  try {
    const indexes = await CustomerModel.collection.indexes()
    const legacyMobile = indexes.find((idx) => idx.name === 'mobile_1')
    if (legacyMobile && !legacyMobile.partialFilterExpression) {
      await CustomerModel.collection.dropIndex('mobile_1')
      console.log('  Migrated legacy mobile_1 index to partial unique index')
    }
    await CustomerModel.syncIndexes()
  } catch (err) {
    console.warn('[warn] Index migration skipped:', err.message)
  }
}

export async function initDataStore() {
  if (dbMode === 'mongodb' && mongoose.connection.readyState === 1) {
    return dbMode
  }
  if (initPromise) {
    return initPromise
  }

  initPromise = (async () => {
    const mongoUri = (process.env.MONGODB_URI || '').trim()
    if (mongoUri) {
      try {
        await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 })
        dbMode = 'mongodb'
        await migrateCustomerIndexes()
        console.log('  Database: MongoDB connected via Mongoose')
        return dbMode
      } catch (err) {
        console.warn(`[warn] MongoDB connection failed (${err.message}). Falling back to local JSON store.`)
      }
    }

    dbMode = 'json'
    await fs.mkdir(DATA_DIR, { recursive: true })
    try {
      await fs.access(DB_FILE)
    } catch {
      await fs.writeFile(DB_FILE, JSON.stringify(createEmptyDb(), null, 2), 'utf8')
    }
    console.log(`  Database: Local JSON store (${DB_FILE})`)
    return dbMode
  })().catch((err) => {
    initPromise = null
    throw err
  })

  return initPromise
}

async function readJsonDb() {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8')
    const parsed = JSON.parse(raw)
    return {
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      loginLogs: Array.isArray(parsed.loginLogs) ? parsed.loginLogs : [],
      orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      supportTickets: Array.isArray(parsed.supportTickets) ? parsed.supportTickets : [],
    }
  } catch {
    return createEmptyDb()
  }
}

function mutateJsonDb(mutator) {
  const next = writeQueue.then(async () => {
    const db = await readJsonDb()
    const result = await mutator(db)
    await fs.mkdir(DATA_DIR, { recursive: true })
    const tmpFile = `${DB_FILE}.${process.pid}.${Date.now()}.tmp`
    await fs.writeFile(tmpFile, JSON.stringify(db, null, 2), 'utf8')
    await fs.rename(tmpFile, DB_FILE)
    return result
  })
  writeQueue = next.catch(() => {})
  return next
}

function toPlain(doc) {
  if (!doc) return null
  return typeof doc.toObject === 'function' ? doc.toObject() : { ...doc }
}

const PROVIDER_ID_FIELD = {
  google: 'googleId',
  facebook: 'facebookId',
  instagram: 'instagramId',
}

// ---------- Customers ----------

export async function findCustomerById(customerId) {
  if (dbMode === 'mongodb') {
    return toPlain(await CustomerModel.findOne({ customerId }).lean())
  }
  const db = await readJsonDb()
  return db.customers.find((c) => c.customerId === customerId) || null
}

export async function findCustomerByMobile(mobile) {
  const cleaned = String(mobile || '').trim()
  if (!cleaned) return null
  if (dbMode === 'mongodb') {
    return toPlain(await CustomerModel.findOne({ mobile: cleaned }).lean())
  }
  const db = await readJsonDb()
  return db.customers.find((c) => c.mobile && c.mobile === cleaned) || null
}

export async function findCustomerByEmail(email) {
  const normalized = String(email || '').trim().toLowerCase()
  if (!normalized) return null
  if (dbMode === 'mongodb') {
    return toPlain(await CustomerModel.findOne({ email: normalized }).lean())
  }
  const db = await readJsonDb()
  return db.customers.find((c) => c.email && c.email.toLowerCase() === normalized) || null
}

export async function findCustomerByProviderId(provider, providerId) {
  const field = PROVIDER_ID_FIELD[provider]
  const id = String(providerId || '').trim()
  if (!field || !id) return null
  if (dbMode === 'mongodb') {
    return toPlain(await CustomerModel.findOne({ [field]: id }).lean())
  }
  const db = await readJsonDb()
  return db.customers.find((c) => c[field] && c[field] === id) || null
}

export async function createCustomer(customerData) {
  const now = new Date().toISOString()
  const record = {
    ...customerData,
    mobile: String(customerData.mobile || '').trim(),
    email: String(customerData.email || '').trim().toLowerCase(),
    authProvider: customerData.authProvider || 'local',
    googleId: customerData.googleId || '',
    facebookId: customerData.facebookId || '',
    instagramId: customerData.instagramId || '',
    socialUsername: customerData.socialUsername || '',
    lastLoginAt: customerData.lastLoginAt || now,
    lastLoginProvider: customerData.lastLoginProvider || customerData.authProvider || 'local',
    loginCount: Number(customerData.loginCount || 1),
    createdAt: now,
    updatedAt: now,
  }
  if (dbMode === 'mongodb') {
    const created = await CustomerModel.create(record)
    return toPlain(created)
  }
  return mutateJsonDb((db) => {
    db.customers.push(record)
    return { ...record }
  })
}

export async function updateCustomerById(customerId, updates) {
  const now = new Date().toISOString()
  if (dbMode === 'mongodb') {
    const updated = await CustomerModel.findOneAndUpdate(
      { customerId },
      { $set: { ...updates, updatedAt: now } },
      { new: true, runValidators: true }
    ).lean()
    return toPlain(updated)
  }
  return mutateJsonDb((db) => {
    const idx = db.customers.findIndex((c) => c.customerId === customerId)
    if (idx === -1) return null
    db.customers[idx] = {
      ...db.customers[idx],
      ...updates,
      updatedAt: now,
    }
    return { ...db.customers[idx] }
  })
}

export async function listAllCustomers() {
  if (dbMode === 'mongodb') {
    const rows = await CustomerModel.find({}).sort({ lastLoginAt: -1, createdAt: -1 }).lean()
    return rows.map(toPlain)
  }
  const db = await readJsonDb()
  return [...db.customers].sort(
    (a, b) =>
      new Date(b.lastLoginAt || b.createdAt || 0).getTime() -
      new Date(a.lastLoginAt || a.createdAt || 0).getTime()
  )
}

// ---------- Login Logs (Admin View) ----------

export async function createLoginLog(logData) {
  const now = new Date().toISOString()
  const record = {
    ...logData,
    loginAt: logData.loginAt || now,
    createdAt: now,
    updatedAt: now,
  }
  if (dbMode === 'mongodb') {
    const created = await LoginLogModel.create(record)
    return toPlain(created)
  }
  return mutateJsonDb((db) => {
    db.loginLogs.unshift(record)
    if (db.loginLogs.length > 500) {
      db.loginLogs = db.loginLogs.slice(0, 500)
    }
    return { ...record }
  })
}

export async function listLoginLogs({ provider = '', customerId = '', limit = 250 } = {}) {
  const max = Math.min(500, Math.max(1, Number(limit) || 250))
  if (dbMode === 'mongodb') {
    const query = {}
    if (provider && provider !== 'all') query.provider = provider
    if (customerId) query.customerId = customerId
    const rows = await LoginLogModel.find(query).sort({ loginAt: -1 }).limit(max).lean()
    return rows.map(toPlain)
  }
  const db = await readJsonDb()
  return db.loginLogs
    .filter((row) => {
      if (provider && provider !== 'all' && row.provider !== provider) return false
      if (customerId && row.customerId !== customerId) return false
      return true
    })
    .sort((a, b) => new Date(b.loginAt || 0).getTime() - new Date(a.loginAt || 0).getTime())
    .slice(0, max)
}

// ---------- Orders ----------

export async function listOrdersByCustomerId(customerId) {
  if (dbMode === 'mongodb') {
    const rows = await OrderModel.find({ customerId }).sort({ createdAt: -1 }).lean()
    return rows.map(toPlain)
  }
  const db = await readJsonDb()
  return db.orders
    .filter((o) => o.customerId === customerId)
    .sort((a, b) => new Date(b.orderDate || b.createdAt).getTime() - new Date(a.orderDate || a.createdAt).getTime())
}

export async function findOrderByIdForCustomer(orderId, customerId) {
  if (dbMode === 'mongodb') {
    return toPlain(await OrderModel.findOne({ orderId, customerId }).lean())
  }
  const db = await readJsonDb()
  return db.orders.find((o) => o.orderId === orderId && o.customerId === customerId) || null
}

export async function createOrder(orderData) {
  const now = new Date().toISOString()
  const record = {
    ...orderData,
    orderDate: orderData.orderDate || now,
    createdAt: now,
    updatedAt: now,
  }
  if (dbMode === 'mongodb') {
    const created = await OrderModel.create(record)
    return toPlain(created)
  }
  return mutateJsonDb((db) => {
    db.orders.unshift(record)
    return { ...record }
  })
}

export async function updateOrderForCustomer(orderId, customerId, updates) {
  const now = new Date().toISOString()
  if (dbMode === 'mongodb') {
    const updated = await OrderModel.findOneAndUpdate(
      { orderId, customerId },
      { $set: { ...updates, updatedAt: now } },
      { new: true }
    ).lean()
    return toPlain(updated)
  }
  return mutateJsonDb((db) => {
    const idx = db.orders.findIndex((o) => o.orderId === orderId && o.customerId === customerId)
    if (idx === -1) return null
    db.orders[idx] = {
      ...db.orders[idx],
      ...updates,
      updatedAt: now,
    }
    return { ...db.orders[idx] }
  })
}

// ---------- Support Tickets ----------

export async function createSupportTicket(ticketData) {
  const now = new Date().toISOString()
  const record = {
    ...ticketData,
    status: 'Open',
    createdAt: now,
    updatedAt: now,
  }
  if (dbMode === 'mongodb') {
    const created = await SupportTicketModel.create(record)
    return toPlain(created)
  }
  return mutateJsonDb((db) => {
    db.supportTickets.unshift(record)
    return { ...record }
  })
}

export async function listSupportTicketsByCustomerId(customerId) {
  if (dbMode === 'mongodb') {
    const rows = await SupportTicketModel.find({ customerId }).sort({ createdAt: -1 }).lean()
    return rows.map(toPlain)
  }
  const db = await readJsonDb()
  return db.supportTickets
    .filter((t) => t.customerId === customerId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
}
