import { SITE_CONFIG } from '../data/siteConfig'

export const ADMIN_TOKEN_STORAGE_KEY = 'bismi_admin_token_v1'

export function getApiBaseUrl() {
  const raw = import.meta.env.VITE_API_BASE_URL || ''
  return raw.trim().replace(/\/+$/, '')
}

export function getStoredAdminToken() {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY) || ''
  } catch {
    return ''
  }
}

export function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

/**
 * Builds subject + plain-text body preview for order confirmation & status emails.
 */
export function buildOrderEmailPreview(order) {
  const status = order.status || 'Confirmed'
  const reference = order.reference || '-'
  const customerName = order.customerName || 'Customer'
  const pickupText = `${order.preferredDate || ''} (${order.preferredTime || ''})`.trim()
  const amount = Math.round(order.confirmedTotal ?? order.estimatedTotal ?? 0).toLocaleString('en-IN')
  const amountText = `${SITE_CONFIG.currencySymbol}${amount}${
    order.confirmedTotal != null ? ' (Confirmed)' : ' (Estimated)'
  }`
  const itemsBlock = (order.items || [])
    .map((item) => `• ${item.name} — ${item.quantity} ${item.unit}`)
    .join('\n')

  let subject = `${SITE_CONFIG.businessName} — Order Update (${reference})`
  let lead = `Here is the latest update on your booking ${reference}.`

  if (status === 'Pending Shop Confirmation') {
    subject = `${SITE_CONFIG.businessName} — Booking Request Received (${reference})`
    lead = 'Thank you for booking with us! Our shop will confirm availability and today’s price shortly.'
  } else if (status === 'Confirmed') {
    subject = `${SITE_CONFIG.businessName} — Order Confirmed (${reference})`
    lead = `Your fresh mutton order has been confirmed and scheduled for pickup at ${SITE_CONFIG.address}.`
  } else if (status === 'Ready for Pickup') {
    subject = `${SITE_CONFIG.businessName} — Order Ready for Pickup (${reference})`
    lead = `Your fresh cuts are packed and ready for pickup at ${SITE_CONFIG.address}.`
  } else if (status === 'Completed') {
    subject = `${SITE_CONFIG.businessName} — Thank You for Your Order (${reference})`
    lead = `Thank you for choosing ${SITE_CONFIG.businessName}! We hope you enjoy your fresh mutton.`
  } else if (status === 'Cancelled') {
    subject = `${SITE_CONFIG.businessName} — Order Cancelled (${reference})`
    lead = `Your booking ${reference} has been cancelled. Please call ${SITE_CONFIG.phoneRaw} if you have questions.`
  }

  const body = [
    `Hello ${customerName},`,
    '',
    lead,
    '',
    `Booking Reference: ${reference}`,
    `Status: ${status}`,
    itemsBlock ? `\nOrder Items:\n${itemsBlock}\n` : null,
    `Pickup: ${pickupText}`,
    `Amount: ${amountText}`,
    order.shopNote ? `Shop Note: ${order.shopNote}` : null,
    '',
    `Address: ${SITE_CONFIG.address}`,
    `Phone: ${SITE_CONFIG.phoneRaw}`,
    '',
    `Thank you,`,
    SITE_CONFIG.businessName,
  ]
    .filter((line) => line !== null)
    .join('\n')

  return { subject, body, pickupText, amountText }
}

/**
 * Builds a manual `mailto:` fallback link when SMTP backend is not configured.
 */
export function buildMailtoUrl(to, subject, body) {
  const email = String(to || '').trim()
  return `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`
}

/**
 * Sends a "Booking Request Received" email when a customer submits the optional email on `/booking`.
 */
export async function sendBookingReceivedEmail(booking) {
  const apiBase = getApiBaseUrl()
  if (!apiBase || !booking?.email || !isValidEmail(booking.email)) {
    return { sent: false, mode: 'skipped' }
  }

  const { pickupText, amountText } = buildOrderEmailPreview({
    ...booking,
    status: 'Pending Shop Confirmation',
  })

  try {
    const response = await fetch(`${apiBase}/api/email/booking-received`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: booking.email.trim(),
        reference: booking.reference,
        customerName: booking.customerName,
        pickupText,
        amountText,
        items: booking.items || [],
      }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok || !data.ok) {
      throw new Error(data.error || `Server returned HTTP ${response.status}`)
    }
    return { sent: true, mode: 'api', messageId: data.messageId || null }
  } catch (err) {
    return { sent: false, mode: 'fallback', error: err.message }
  }
}

/**
 * Sends an automatic Order Confirmation / Status Update email via the Node.js SMTP backend.
 * Protected by the admin session Bearer token.
 */
export async function sendOrderEmailNotification(order, overrideEmail) {
  const recipient = String(overrideEmail ?? order?.email ?? '').trim()
  if (!recipient || !isValidEmail(recipient)) {
    return { sent: false, mode: 'no_email' }
  }

  const apiBase = getApiBaseUrl()
  if (!apiBase) {
    return { sent: false, mode: 'manual' }
  }

  const token = getStoredAdminToken()
  if (!token) {
    return { sent: false, mode: 'fallback', error: 'Sign in again to send automatic confirmation emails.' }
  }

  const { pickupText, amountText } = buildOrderEmailPreview(order)

  try {
    const response = await fetch(`${apiBase}/api/email/send-order-notification`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({
        to: recipient,
        reference: order.reference,
        customerName: order.customerName,
        status: order.status,
        pickupText,
        amountText,
        shopNote: order.shopNote || '',
        items: order.items || [],
      }),
    })
    const data = await response.json().catch(() => ({}))
    if (!response.ok || !data.ok) {
      throw new Error(data.error || `Server returned HTTP ${response.status}`)
    }
    return { sent: true, mode: 'api', messageId: data.messageId || null }
  } catch (err) {
    return { sent: false, mode: 'fallback', error: err.message }
  }
}
