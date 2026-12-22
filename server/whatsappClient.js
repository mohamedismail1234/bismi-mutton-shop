/**
 * Meta WhatsApp Cloud API client using native fetch (Node 20+).
 * Docs: https://developers.facebook.com/docs/whatsapp/cloud-api/reference/messages
 */

export function normalizeIndianPhone(raw) {
  const digits = String(raw || '').replace(/\D/g, '')
  if (digits.length === 10) return `91${digits}`
  return digits
}

export function isWhatsAppConfigured(env = process.env) {
  return Boolean(env.WHATSAPP_PHONE_NUMBER_ID && env.WHATSAPP_ACCESS_TOKEN)
}

/**
 * Builds the Meta Graph API payload for either:
 * - `template` mode (recommended: delivers anytime outside 24h customer window)
 * - `text` mode (testing / within 24h window after customer messages your number)
 *
 * Suggested Meta template (`bismi_order_update`, Language: `en_US`):
 *   Hello {{1}},
 *   Your BISMI MUTTON SHOP booking *{{2}}* is now *{{3}}*.
 *   Pickup: {{4}}
 *   Amount: {{5}}
 *   For help, call 8012222008. Thank you!
 */
export function buildMetaPayload({ to, customerName, reference, status, pickupText, amountText, message }, env = process.env) {
  const mode = (env.WHATSAPP_MODE || 'template').toLowerCase()

  if (mode === 'text') {
    return {
      messaging_product: 'whatsapp',
      recipient_type: 'individual',
      to,
      type: 'text',
      text: {
        preview_url: false,
        body: message,
      },
    }
  }

  return {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to,
    type: 'template',
    template: {
      name: env.WHATSAPP_TEMPLATE_NAME || 'bismi_order_update',
      language: {
        code: env.WHATSAPP_TEMPLATE_LANG || 'en_US',
      },
      components: [
        {
          type: 'body',
          parameters: [
            { type: 'text', text: String(customerName || 'Customer') },
            { type: 'text', text: String(reference || '-') },
            { type: 'text', text: String(status || 'Updated') },
            { type: 'text', text: String(pickupText || 'As scheduled') },
            { type: 'text', text: String(amountText || 'Confirmed in store') },
          ],
        },
      ],
    },
  }
}

export async function sendWhatsAppCloudMessage(orderInput, env = process.env) {
  if (!isWhatsAppConfigured(env)) {
    const err = new Error(
      'Missing WHATSAPP_PHONE_NUMBER_ID or WHATSAPP_ACCESS_TOKEN in server environment.'
    )
    err.statusCode = 503
    throw err
  }

  const to = normalizeIndianPhone(orderInput.to)
  if (!/^\d{11,15}$/.test(to)) {
    const err = new Error('Invalid recipient phone number. Provide a 10-digit Indian mobile number or E.164 digits.')
    err.statusCode = 400
    throw err
  }

  const version = env.WHATSAPP_API_VERSION || 'v22.0'
  const endpoint = `https://graph.facebook.com/${version}/${env.WHATSAPP_PHONE_NUMBER_ID}/messages`
  const payload = buildMetaPayload({ ...orderInput, to }, env)

  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env.WHATSAPP_ACCESS_TOKEN}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  })

  const data = await response.json().catch(() => ({}))

  if (!response.ok) {
    const metaMsg = data?.error?.message || `Meta Graph API returned HTTP ${response.status}`
    const err = new Error(metaMsg)
    err.statusCode = response.status >= 400 && response.status < 600 ? response.status : 502
    err.metaError = data?.error || null
    throw err
  }

  return {
    messageId: data?.messages?.[0]?.id || null,
    to,
    mode: (env.WHATSAPP_MODE || 'template').toLowerCase(),
  }
}
