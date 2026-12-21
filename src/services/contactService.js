const CONTACT_STORAGE_KEY = 'bismi_contact_inquiries_v1'

/**
 * Frontend contact inquiry service with LocalStorage fallback.
 * Integration point: replace implementation with your email service (e.g., Formspree,
 * EmailJS, Resend) or backend endpoint POST /api/contact.
 */
export async function submitContactInquiry(payload) {
  await new Promise((resolve) => setTimeout(resolve, 500))

  const inquiry = {
    id: `INQ-${Date.now().toString().slice(-6)}`,
    createdAt: new Date().toISOString(),
    ...payload,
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
