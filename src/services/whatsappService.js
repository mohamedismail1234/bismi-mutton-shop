import { SITE_CONFIG } from '../data/siteConfig'

/**
 * Normalizes a customer phone number for WhatsApp `wa.me` links (defaults to +91 for 10-digit Indian numbers).
 */
export function normalizeIndianWhatsApp(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  return digits
}

/**
 * Formats a clean customer WhatsApp notification message tailored to the order's status.
 */
export function buildCustomerOrderMessage(order) {
  const amount = Math.round(order.confirmedTotal ?? order.estimatedTotal ?? 0).toLocaleString('en-IN')
  const itemsBlock = (order.items || [])
    .map((item) => `• ${item.name} — ${item.quantity} ${item.unit}`)
    .join('\n')

  let headline = `Update on your booking *${order.reference}*`
  let closing = `For any help, call us at ${SITE_CONFIG.phoneRaw}. Thank you!`

  if (order.status === 'Confirmed') {
    headline = `✅ *Your Order Is Confirmed!*`
    closing = `Please visit us at ${SITE_CONFIG.address} during your pickup slot. For help, call ${SITE_CONFIG.phoneRaw}. Thank you for choosing ${SITE_CONFIG.businessName}!`
  } else if (order.status === 'Ready for Pickup') {
    headline = `🛍️ *Your Order Is Ready for Pickup!*`
    closing = `Your fresh cuts are packed and ready at ${SITE_CONFIG.address}. Call ${SITE_CONFIG.phoneRaw} if you need directions.`
  } else if (order.status === 'Completed') {
    headline = `🙏 *Thank You for Your Order!*`
    closing = `We hope you enjoy your fresh mutton from ${SITE_CONFIG.businessName}. Call or WhatsApp ${SITE_CONFIG.phoneRaw} anytime to book again!`
  } else if (order.status === 'Cancelled') {
    headline = `❌ *Order Cancelled*`
    closing = `Your booking *${order.reference}* has been cancelled. If this was a mistake or you'd like to rebook, call or WhatsApp ${SITE_CONFIG.phoneRaw}.`
  }

  return [
    `Hello ${order.customerName},`,
    '',
    headline,
    `*${SITE_CONFIG.businessName}*`,
    `Booking Ref: *${order.reference}*`,
    `Status: *${order.status}*`,
    '',
    itemsBlock ? `*Order Items*\n${itemsBlock}\n` : null,
    `Pickup: ${order.preferredDate} (${order.preferredTime})`,
    `Amount: *${SITE_CONFIG.currencySymbol}${amount}*${
      order.confirmedTotal != null ? ' (Confirmed)' : ' (Estimated)'
    }`,
    order.shopNote ? `Shop Note: ${order.shopNote}` : null,
    '',
    closing,
  ]
    .filter((line) => line !== null)
    .join('\n')
}

/**
 * Builds a `https://wa.me/...` URL directly targeting the customer's provided mobile / WhatsApp number.
 */
export function buildCustomerWhatsAppUrl(order, customMessage, overridePhone) {
  const phone = normalizeIndianWhatsApp(overridePhone || order.whatsappNumber || order.mobile)
  const message = customMessage ?? buildCustomerOrderMessage(order)
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`
}

/**
 * Optional backend webhook integration point for fully automated silent WhatsApp delivery
 * (e.g., Meta WhatsApp Business Cloud API, Twilio, Interakt, or AiSensy).
 *
 * Configure `VITE_WHATSAPP_WEBHOOK_URL` pointing to your backend endpoint that holds
 * the WhatsApp API credentials securely. When unset, returns `{ sent: false, mode: 'manual' }`
 * so the Admin Panel opens the one-click WhatsApp confirmation modal instead.
 */
export async function sendAutomatedWhatsAppNotification(order, message) {
  const webhookUrl = import.meta.env.VITE_WHATSAPP_WEBHOOK_URL
  if (!webhookUrl) {
    return { sent: false, mode: 'manual' }
  }

  try {
    const response = await fetch(webhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: normalizeIndianWhatsApp(order.whatsappNumber || order.mobile),
        reference: order.reference,
        customerName: order.customerName,
        status: order.status,
        message,
      }),
    })
    if (!response.ok) {
      throw new Error(`Webhook returned ${response.status}`)
    }
    return { sent: true, mode: 'api' }
  } catch (err) {
    return { sent: false, mode: 'fallback', error: err.message }
  }
}
