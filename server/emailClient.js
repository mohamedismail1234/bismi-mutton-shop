import nodemailer from 'nodemailer'

const SHOP_NAME = 'BISMI MUTTON SHOP'
const SHOP_ADDRESS = 'Sethu Road, Anna Nagar, Peravurani, Tamil Nadu'
const SHOP_PHONE = '8012222008'

export function isEmailConfigured(env = process.env) {
  return Boolean(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS)
}

export function isValidEmail(email) {
  return typeof email === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function createTransporter(env = process.env) {
  const port = Number(env.SMTP_PORT || 465)
  const secure =
    env.SMTP_SECURE !== undefined ? String(env.SMTP_SECURE).toLowerCase() === 'true' : port === 465

  return nodemailer.createTransport({
    host: env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: env.SMTP_USER,
      pass: env.SMTP_PASS,
    },
  })
}

export function buildOrderEmailContent(order) {
  const status = order.status || 'Confirmed'
  const customerName = order.customerName || 'Customer'
  const reference = order.reference || '-'
  const pickupText = order.pickupText || `${order.preferredDate || ''} ${order.preferredTime || ''}`.trim() || 'As scheduled'
  const amountText = order.amountText || 'Confirmed in store'
  const shopNote = order.shopNote || ''
  const items = Array.isArray(order.items) ? order.items : []

  let subject = `${SHOP_NAME} — Order Update (${reference})`
  let heading = 'Order Status Update'
  let lead = `Here is the latest update on your booking ${reference}.`
  let accentColor = '#153425'

  if (status === 'Pending Shop Confirmation') {
    subject = `${SHOP_NAME} — Booking Request Received (${reference})`
    heading = 'Booking Request Received!'
    lead =
      'Thank you for booking with us! Our shop will confirm final cut availability and today’s price shortly.'
  } else if (status === 'Confirmed') {
    subject = `${SHOP_NAME} — Order Confirmed (${reference})`
    heading = 'Your Order Is Confirmed!'
    lead = `Great news! Your fresh mutton booking has been confirmed and scheduled for pickup at ${SHOP_ADDRESS}.`
  } else if (status === 'Ready for Pickup') {
    subject = `${SHOP_NAME} — Order Ready for Pickup (${reference})`
    heading = 'Your Order Is Ready for Pickup!'
    lead = `Your fresh cuts are packed and waiting for you at ${SHOP_ADDRESS}.`
  } else if (status === 'Completed') {
    subject = `${SHOP_NAME} — Thank You for Your Order (${reference})`
    heading = 'Thank You for Choosing Us!'
    lead = 'We hope you enjoy your fresh mutton. We look forward to serving your family again!'
  } else if (status === 'Cancelled') {
    subject = `${SHOP_NAME} — Order Cancelled (${reference})`
    heading = 'Order Cancelled'
    lead = `Your booking ${reference} has been cancelled. If this was a mistake or you would like to rebook, please call us.`
    accentColor = '#7f1d1d'
  }

  const itemsText = items.length
    ? items.map((item) => `  - ${item.name}: ${item.quantity} ${item.unit}`).join('\n')
    : ''

  const text = [
    `Hello ${customerName},`,
    '',
    heading,
    lead,
    '',
    `Booking Reference: ${reference}`,
    `Status: ${status}`,
    itemsText ? `\nOrder Items:\n${itemsText}\n` : '',
    `Pickup Slot: ${pickupText}`,
    `Amount: ${amountText}`,
    shopNote ? `Shop Note: ${shopNote}` : '',
    '',
    `Address: ${SHOP_ADDRESS}`,
    `Phone / WhatsApp: ${SHOP_PHONE}`,
    '',
    `Thank you,`,
    SHOP_NAME,
  ]
    .filter((line) => line !== '')
    .join('\n')

  const itemsHtml = items.length
    ? `
      <table width="100%" cellpadding="0" cellspacing="0" style="margin:16px 0;border-collapse:collapse;border:1px solid #e3dac6;border-radius:10px;overflow:hidden;">
        <thead>
          <tr style="background:#f7f3ea;text-align:left;">
            <th style="padding:10px 14px;font-size:12px;color:#34473d;text-transform:uppercase;letter-spacing:0.06em;">Item</th>
            <th style="padding:10px 14px;font-size:12px;color:#34473d;text-transform:uppercase;letter-spacing:0.06em;text-align:right;">Qty</th>
          </tr>
        </thead>
        <tbody>
          ${items
            .map(
              (item) => `
              <tr>
                <td style="padding:10px 14px;font-size:14px;color:#17241d;border-top:1px solid #efe9da;">${escapeHtml(item.name)}</td>
                <td style="padding:10px 14px;font-size:14px;color:#153425;font-weight:600;border-top:1px solid #efe9da;text-align:right;">${escapeHtml(item.quantity)} ${escapeHtml(item.unit)}</td>
              </tr>`
            )
            .join('')}
        </tbody>
      </table>`
    : ''

  const html = `
<!doctype html>
<html>
  <body style="margin:0;padding:0;background:#f7f3ea;font-family:Arial,Helvetica,sans-serif;color:#17241d;">
    <table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 16px;background:#f7f3ea;">
      <tr>
        <td align="center">
          <table width="100%" cellpadding="0" cellspacing="0" style="max-width:580px;background:#ffffff;border-radius:18px;overflow:hidden;border:1px solid #e3dac6;">
            <tr>
              <td style="background:${accentColor};padding:26px 28px;text-align:center;">
                <p style="margin:0;font-size:11px;letter-spacing:0.22em;color:#d8b970;text-transform:uppercase;font-weight:700;">${SHOP_NAME}</p>
                <h1 style="margin:10px 0 0;font-size:26px;color:#ffffff;font-family:Georgia,'Times New Roman',serif;font-weight:600;">${escapeHtml(heading)}</h1>
              </td>
            </tr>
            <tr>
              <td style="padding:26px 28px;">
                <p style="margin:0 0 12px;font-size:15px;color:#17241d;">Hello <strong>${escapeHtml(customerName)}</strong>,</p>
                <p style="margin:0 0 18px;font-size:14px;line-height:1.6;color:#34473d;">${escapeHtml(lead)}</p>

                <table width="100%" cellpadding="0" cellspacing="0" style="background:#fcfbf8;border:1px solid #e3dac6;border-radius:12px;margin-bottom:16px;">
                  <tr>
                    <td style="padding:12px 16px;font-size:13px;color:#5b6e64;border-bottom:1px solid #efe9da;">Booking Reference</td>
                    <td style="padding:12px 16px;font-size:14px;color:#153425;font-weight:700;text-align:right;font-family:monospace;border-bottom:1px solid #efe9da;">${escapeHtml(reference)}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;font-size:13px;color:#5b6e64;border-bottom:1px solid #efe9da;">Status</td>
                    <td style="padding:12px 16px;font-size:13px;color:#153425;font-weight:700;text-align:right;border-bottom:1px solid #efe9da;">${escapeHtml(status)}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;font-size:13px;color:#5b6e64;border-bottom:1px solid #efe9da;">Pickup Slot</td>
                    <td style="padding:12px 16px;font-size:13px;color:#17241d;font-weight:600;text-align:right;border-bottom:1px solid #efe9da;">${escapeHtml(pickupText)}</td>
                  </tr>
                  <tr>
                    <td style="padding:12px 16px;font-size:13px;color:#5b6e64;">Amount</td>
                    <td style="padding:12px 16px;font-size:15px;color:#153425;font-weight:700;text-align:right;">${escapeHtml(amountText)}</td>
                  </tr>
                </table>

                ${itemsHtml}

                ${
                  shopNote
                    ? `<div style="margin:14px 0;padding:12px 16px;background:#f8f2df;border-left:3px solid #c5a255;border-radius:8px;font-size:13px;color:#17241d;"><strong>Shop Note:</strong> ${escapeHtml(shopNote)}</div>`
                    : ''
                }

                <p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#5b6e64;">
                  <strong>Store Address:</strong> ${SHOP_ADDRESS}<br />
                  <strong>Phone / WhatsApp:</strong> ${SHOP_PHONE}
                </p>
              </td>
            </tr>
            <tr>
              <td style="background:#f7f3ea;padding:16px 28px;text-align:center;font-size:12px;color:#5b6e64;border-top:1px solid #efe9da;">
                &copy; ${new Date().getFullYear()} ${SHOP_NAME} &bull; Premium Mutton Daily
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim()

  return { subject, text, html }
}

export async function sendOrderConfirmationEmail(orderInput, env = process.env) {
  if (!isEmailConfigured(env)) {
    const err = new Error(
      'Missing SMTP_HOST, SMTP_USER, or SMTP_PASS in server environment.'
    )
    err.statusCode = 503
    throw err
  }

  const to = String(orderInput.to || '').trim()
  if (!isValidEmail(to)) {
    const err = new Error('Invalid recipient email address.')
    err.statusCode = 400
    throw err
  }

  const fromName = env.SMTP_FROM_NAME || SHOP_NAME
  const fromEmail = env.SMTP_FROM_EMAIL || env.SMTP_USER
  const { subject, text, html } = buildOrderEmailContent(orderInput)

  const transporter = createTransporter(env)
  const info = await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to,
    bcc: env.SMTP_OWNER_BCC && isValidEmail(env.SMTP_OWNER_BCC) ? env.SMTP_OWNER_BCC : undefined,
    subject,
    text,
    html,
  })

  return {
    messageId: info.messageId || null,
    to,
    subject,
  }
}

export async function sendSupportTicketEmail(ticket, env = process.env) {
  if (!isEmailConfigured(env)) {
    return { sent: false, skipped: true }
  }
  const recipient = (env.SMTP_OWNER_BCC || env.SMTP_FROM_EMAIL || env.SMTP_USER || '').trim()
  if (!isValidEmail(recipient)) {
    return { sent: false, skipped: true }
  }

  const fromName = env.SMTP_FROM_NAME || SHOP_NAME
  const fromEmail = env.SMTP_FROM_EMAIL || env.SMTP_USER
  const subject = `${SHOP_NAME} — Support Ticket ${ticket.ticketId} (${ticket.issueCategory})`
  const text = [
    `New Customer Support Request`,
    `Ticket ID: ${ticket.ticketId}`,
    `Customer: ${ticket.customerName}`,
    `Mobile: ${ticket.mobile}`,
    ticket.orderId ? `Order ID: ${ticket.orderId}` : '',
    `Category: ${ticket.issueCategory}`,
    '',
    `Message:`,
    ticket.message,
  ]
    .filter(Boolean)
    .join('\n')

  const html = `
<!doctype html>
<html>
  <body style="margin:0;padding:24px;background:#f5f5f7;font-family:Arial,Helvetica,sans-serif;color:#1f2937;">
    <table width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e5e7eb;">
      <tr>
        <td style="background:#5c111e;padding:20px 24px;color:#ffffff;">
          <p style="margin:0;font-size:11px;letter-spacing:0.2em;color:#d8b970;text-transform:uppercase;font-weight:700;">${SHOP_NAME} Support</p>
          <h2 style="margin:6px 0 0;font-size:20px;">Ticket ${escapeHtml(ticket.ticketId)}</h2>
        </td>
      </tr>
      <tr>
        <td style="padding:20px 24px;font-size:14px;line-height:1.6;">
          <p style="margin:0 0 8px;"><strong>Customer:</strong> ${escapeHtml(ticket.customerName)}</p>
          <p style="margin:0 0 8px;"><strong>Mobile:</strong> ${escapeHtml(ticket.mobile)}</p>
          ${ticket.orderId ? `<p style="margin:0 0 8px;"><strong>Order ID:</strong> ${escapeHtml(ticket.orderId)}</p>` : ''}
          <p style="margin:0 0 14px;"><strong>Category:</strong> ${escapeHtml(ticket.issueCategory)}</p>
          <div style="padding:12px 14px;background:#f9fafb;border-left:3px solid #c5a255;border-radius:6px;white-space:pre-wrap;">${escapeHtml(ticket.message)}</div>
        </td>
      </tr>
    </table>
  </body>
</html>`.trim()

  const transporter = createTransporter(env)
  const info = await transporter.sendMail({
    from: `"${fromName}" <${fromEmail}>`,
    to: recipient,
    subject,
    text,
    html,
  })
  return { sent: true, messageId: info.messageId || null }
}

