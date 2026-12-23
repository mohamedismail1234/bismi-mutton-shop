import { SITE_CONFIG } from '../data/siteConfig'

/**
 * Normalizes a customer phone number for manual `wa.me` links (defaults to +91 for 10-digit Indian numbers).
 */
export function normalizeIndianWhatsApp(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  return digits
}

/**
 * Formats a manual WhatsApp chat message for customer order updates.
 */
export function buildCustomerOrderMessage(order) {
  const amount = Math.round(order.confirmedTotal ?? order.estimatedTotal ?? 0).toLocaleString('en-IN')
  const itemsBlock = (order.items || [])
    .map((item) => `• ${item.name} — ${item.quantity} ${item.unit}`)
    .join('\n')

  return [
    `Hello ${order.customerName},`,
    `Update from *${SITE_CONFIG.businessName}* regarding booking *${order.reference}*.`,
    `Status: *${order.status}*`,
    itemsBlock ? `\n${itemsBlock}\n` : null,
    `Pickup: ${order.preferredDate} (${order.preferredTime})`,
    `Amount: ${SITE_CONFIG.currencySymbol}${amount}${order.confirmedTotal != null ? ' (Confirmed)' : ' (Estimated)'}`,
    order.shopNote ? `Note: ${order.shopNote}` : null,
    `Address: ${SITE_CONFIG.address}`,
    `Phone: ${SITE_CONFIG.phoneRaw}`,
  ]
    .filter((line) => line !== null)
    .join('\n')
}

/**
 * Builds a manual `https://wa.me/...` link (no automatic sending).
 */
export function buildCustomerWhatsAppUrl(order, customMessage, overridePhone) {
  const phone = normalizeIndianWhatsApp(overridePhone || order.whatsappNumber || order.mobile)
  const message = customMessage ?? buildCustomerOrderMessage(order)
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}
