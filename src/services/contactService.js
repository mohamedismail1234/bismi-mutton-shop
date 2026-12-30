import { getApiBaseUrl } from './emailService'

const CONTACT_STORAGE_KEY = 'bismi_contact_inquiries_v1'

/**
 * Submits a contact inquiry to MongoDB via POST /api/contact with a local cache fallback.
 */
export async function submitContactInquiry(payload) {
  let inquiry = {
    id: `INQ-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
    ...payload,
  }

  try {
    const apiBase = getApiBaseUrl()
    const res = await fetch(`${apiBase}/api/contact`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))
    if (res.ok && data.ok && data.inquiry) {
      inquiry = data.inquiry
    }
  } catch {
    // Non-fatal fallback
  }

  try {
    const raw = localStorage.getItem(CONTACT_STORAGE_KEY)
    const list = raw ? JSON.parse(raw) : []
    localStorage.setItem(CONTACT_STORAGE_KEY, JSON.stringify([inquiry, ...list].slice(0, 20)))
  } catch {
    // Non-fatal fallback
  }

  return inquiry
}
