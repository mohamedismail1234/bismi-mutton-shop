import { SITE_CONFIG, buildWhatsAppUrl } from '../data/siteConfig'

export const BOOKING_STORAGE_KEY = 'bismi_mutton_bookings_v1'

export const ORDER_STATUSES = [
  'Pending Shop Confirmation',
  'Confirmed',
  'Ready for Pickup',
  'Completed',
  'Cancelled',
]

/**
 * Generates a readable unique booking reference, e.g. BMS-261221-4829
 */
export function generateBookingRef() {
  const now = new Date()
  const yy = String(now.getFullYear()).slice(-2)
  const mm = String(now.getMonth() + 1).padStart(2, '0')
  const dd = String(now.getDate()).padStart(2, '0')
  const rand = Math.floor(1000 + Math.random() * 9000)
  return `BMS-${yy}${mm}${dd}-${rand}`
}

/**
 * Loads temporarily saved bookings from LocalStorage.
 * Replace this implementation with an API GET request when connecting a backend.
 */
export function getSavedBookings() {
  try {
    const raw = localStorage.getItem(BOOKING_STORAGE_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

/**
 * Persists a booking request to LocalStorage.
 * Integration point: swap body with fetch('/api/bookings', { method: 'POST', ... })
 * when a backend or database is configured.
 */
export async function submitBookingRequest(payload) {
  // Simulate brief network latency for crisp UI loading state
  await new Promise((resolve) => setTimeout(resolve, 450))

  const reference = generateBookingRef()
  const record = {
    reference,
    createdAt: new Date().toISOString(),
    status: 'Pending Shop Confirmation',
    ...payload,
  }

  try {
    const existing = getSavedBookings()
    localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify([record, ...existing].slice(0, 100)))
  } catch {
    // Non-fatal: still return booking confirmation even if storage is restricted
  }

  return record
}

/**
 * Formats booking details into a clean WhatsApp message to send to 8012222008.
 */
export function buildBookingWhatsAppUrl(booking) {
  const itemLines = booking.items
    .map(
      (item, idx) =>
        `${idx + 1}. ${item.name} — ${item.quantity} ${item.unit} (Est. ${SITE_CONFIG.currencySymbol}${Math.round(
          item.lineTotal
        ).toLocaleString('en-IN')})`
    )
    .join('\n')

  const message = [
    `*${SITE_CONFIG.businessName} — New Booking Request*`,
    `Reference: ${booking.reference}`,
    '',
    `*Customer Details*`,
    `Name: ${booking.customerName}`,
    `Mobile: ${booking.mobile}`,
    booking.whatsappNumber ? `WhatsApp: ${booking.whatsappNumber}` : null,
    booking.email ? `Email: ${booking.email}` : null,
    '',
    `*Order Items*`,
    itemLines,
    '',
    `Estimated Total Qty: ${booking.totalSummaryText}`,
    `Estimated Amount: ${SITE_CONFIG.currencySymbol}${Math.round(
      booking.estimatedTotal
    ).toLocaleString('en-IN')} (sample estimate)`,
    `Preferred Date: ${booking.preferredDate}`,
    `Preferred Pickup Time: ${booking.preferredTime}`,
    booking.instructions ? `Special Instructions: ${booking.instructions}` : null,
    '',
    'Please confirm final availability and today’s price. Thank you!',
  ]
    .filter(Boolean)
    .join('\n')

  return buildWhatsAppUrl(message)
}
