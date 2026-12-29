import { Download, Printer } from 'lucide-react'
import DashboardModal from './DashboardModal'
import { SITE_CONFIG } from '../../data/siteConfig'

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
}

function formatDateTime(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function buildInvoiceHtml(order, customer) {
  const itemsRows = (order.items || [])
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;">${escapeHtml(item.name)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${escapeHtml(item.quantity)} ${escapeHtml(item.unit)}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;">${SITE_CONFIG.currencySymbol}${Number(item.unitPrice || 0).toLocaleString('en-IN')}</td>
        <td style="padding:10px 12px;border-bottom:1px solid #e5e7eb;text-align:right;font-weight:700;">${SITE_CONFIG.currencySymbol}${Math.round(item.lineTotal || 0).toLocaleString('en-IN')}</td>
      </tr>`
    )
    .join('')

  return `<!doctype html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Invoice ${escapeHtml(order.orderId)} — ${SITE_CONFIG.businessName}</title>
</head>
<body style="font-family:Arial,Helvetica,sans-serif;color:#1f2937;padding:32px;max-width:760px;margin:0 auto;">
  <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #6B1220;padding-bottom:16px;">
    <div>
      <h1 style="margin:0;color:#6B1220;font-size:24px;">${SITE_CONFIG.businessName}</h1>
      <p style="margin:4px 0 0;font-size:12px;color:#9E7B2F;letter-spacing:0.15em;text-transform:uppercase;">${SITE_CONFIG.tagline}</p>
      <p style="margin:8px 0 0;font-size:12px;color:#4b5563;">${SITE_CONFIG.address}<br/>Phone: ${SITE_CONFIG.phoneDisplay}</p>
    </div>
    <div style="text-align:right;">
      <h2 style="margin:0;font-size:18px;color:#111827;">ORDER INVOICE</h2>
      <p style="margin:6px 0 0;font-size:13px;"><strong>Order ID:</strong> ${escapeHtml(order.orderId)}</p>
      <p style="margin:4px 0 0;font-size:12px;color:#4b5563;">${escapeHtml(formatDateTime(order.orderDate))}</p>
      <p style="margin:4px 0 0;font-size:12px;"><strong>Status:</strong> ${escapeHtml(order.status)}</p>
    </div>
  </div>

  <div style="display:flex;justify-content:space-between;gap:24px;margin:20px 0;font-size:13px;">
    <div>
      <p style="margin:0;font-size:11px;color:#6b7280;text-transform:uppercase;font-weight:700;">Bill To</p>
      <p style="margin:4px 0 0;font-weight:700;">${escapeHtml(customer?.fullName || 'Customer')}</p>
      <p style="margin:2px 0 0;">Mobile: ${escapeHtml(customer?.mobile || '-')}</p>
      ${customer?.email ? `<p style="margin:2px 0 0;">Email: ${escapeHtml(customer.email)}</p>` : ''}
    </div>
    <div style="text-align:right;">
      <p style="margin:0;font-size:11px;color:#6b7280;text-transform:uppercase;font-weight:700;">Delivery / Pickup</p>
      <p style="margin:4px 0 0;max-width:280px;">${escapeHtml(order.deliveryAddress || SITE_CONFIG.address)}</p>
      <p style="margin:4px 0 0;"><strong>Payment:</strong> ${escapeHtml(order.paymentMethod)} (${escapeHtml(order.paymentStatus)})</p>
    </div>
  </div>

  <table style="width:100%;border-collapse:collapse;font-size:13px;margin-top:12px;">
    <thead>
      <tr style="background:#6B1220;color:#ffffff;text-align:left;">
        <th style="padding:10px 12px;">Item</th>
        <th style="padding:10px 12px;text-align:right;">Quantity</th>
        <th style="padding:10px 12px;text-align:right;">Rate</th>
        <th style="padding:10px 12px;text-align:right;">Amount</th>
      </tr>
    </thead>
    <tbody>${itemsRows}</tbody>
    <tfoot>
      <tr>
        <td colspan="3" style="padding:14px 12px;text-align:right;font-size:15px;font-weight:700;color:#4A0D16;">Total Amount</td>
        <td style="padding:14px 12px;text-align:right;font-size:18px;font-weight:700;color:#6B1220;">${SITE_CONFIG.currencySymbol}${Math.round(order.totalAmount || 0).toLocaleString('en-IN')}</td>
      </tr>
    </tfoot>
  </table>

  <p style="margin-top:24px;font-size:11px;color:#6b7280;border-top:1px solid #e5e7eb;padding-top:12px;">
    Thank you for choosing ${SITE_CONFIG.businessName}. Sample online prices are subject to final weight and daily market rate confirmation at delivery/pickup.
  </p>
</body>
</html>`
}

export default function OrderInvoiceModal({ open, order, customer, onClose }) {
  if (!order) return null

  const handlePrint = () => {
    const win = window.open('', '_blank', 'width=840,height=720')
    if (!win) return
    win.document.write(buildInvoiceHtml(order, customer))
    win.document.close()
    win.focus()
    win.setTimeout(() => win.print(), 250)
  }

  const handleDownload = () => {
    const html = buildInvoiceHtml(order, customer)
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `BISMI-Invoice-${order.orderId}.html`
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <DashboardModal
      open={open}
      onClose={onClose}
      title={`Invoice — ${order.orderId}`}
      subtitle={`Ordered on ${formatDateTime(order.orderDate)}`}
      maxWidth="max-w-2xl"
    >
      <div className="space-y-5">
        {/* Invoice preview sheet */}
        <div className="rounded-xl border border-neutral-200 bg-white p-5 sm:p-6">
          <div className="flex flex-col justify-between gap-4 border-b-2 border-[#6B1220] pb-4 sm:flex-row">
            <div>
              <h4 className="font-serif text-2xl font-bold text-[#6B1220]">
                {SITE_CONFIG.businessName}
              </h4>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9E7B2F]">
                {SITE_CONFIG.tagline}
              </p>
              <p className="mt-2 text-xs text-neutral-600">{SITE_CONFIG.address}</p>
              <p className="text-xs text-neutral-600">Phone: {SITE_CONFIG.phoneDisplay}</p>
            </div>
            <div className="sm:text-right">
              <p className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Order Summary
              </p>
              <p className="mt-1 font-mono text-base font-bold text-[#4A0D16]">{order.orderId}</p>
              <p className="mt-1 text-xs text-neutral-600">{order.paymentMethod}</p>
              <p className="text-xs font-semibold text-[#6B1220]">
                Payment: {order.paymentStatus}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 text-xs sm:grid-cols-2">
            <div>
              <p className="font-bold uppercase tracking-wider text-neutral-400">Customer</p>
              <p className="mt-1 text-sm font-semibold text-neutral-900">
                {customer?.fullName || 'Customer'}
              </p>
              <p className="text-neutral-600">{customer?.mobile}</p>
              {customer?.email && <p className="text-neutral-600">{customer.email}</p>}
            </div>
            <div className="sm:text-right">
              <p className="font-bold uppercase tracking-wider text-neutral-400">
                Delivery Address
              </p>
              <p className="mt-1 text-neutral-700">{order.deliveryAddress}</p>
            </div>
          </div>

          <div className="mt-5 overflow-x-auto rounded-lg border border-neutral-200">
            <table className="w-full min-w-[420px] text-left text-xs">
              <thead className="bg-[#6B1220] text-white">
                <tr>
                  <th className="px-3.5 py-2.5 font-semibold">Cut / Item</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Qty</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Rate</th>
                  <th className="px-3.5 py-2.5 text-right font-semibold">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-100">
                {(order.items || []).map((item, idx) => (
                  <tr key={`${item.productId}-${idx}`}>
                    <td className="px-3.5 py-2.5 font-medium text-neutral-900">{item.name}</td>
                    <td className="px-3.5 py-2.5 text-right text-neutral-700">
                      {item.quantity} {item.unit}
                    </td>
                    <td className="px-3.5 py-2.5 text-right text-neutral-700">
                      {SITE_CONFIG.currencySymbol}
                      {Number(item.unitPrice || 0).toLocaleString('en-IN')}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-bold text-neutral-900">
                      {SITE_CONFIG.currencySymbol}
                      {Math.round(item.lineTotal || 0).toLocaleString('en-IN')}
                    </td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-[#FAFAFB]">
                <tr>
                  <td colSpan={3} className="px-3.5 py-3 text-right text-sm font-bold text-[#4A0D16]">
                    Total Amount
                  </td>
                  <td className="px-3.5 py-3 text-right font-serif text-xl font-bold text-[#6B1220]">
                    {SITE_CONFIG.currencySymbol}
                    {Math.round(order.totalAmount || 0).toLocaleString('en-IN')}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#6B1220]/30 bg-white px-4 py-2.5 text-sm font-semibold text-[#6B1220] transition-colors hover:bg-[#6B1220]/5"
          >
            <Download className="h-4 w-4" />
            Download Invoice
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B1220] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#520D18]"
          >
            <Printer className="h-4 w-4 text-[#D8B970]" />
            Print Invoice
          </button>
        </div>
      </div>
    </DashboardModal>
  )
}
