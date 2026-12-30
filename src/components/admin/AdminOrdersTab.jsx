import { useMemo, useState } from 'react'
import {
  Search,
  Phone,
  MessageCircle,
  Mail,
  Eye,
  Trash2,
  Plus,
  Download,
  RefreshCw,
  Check,
  Copy,
  Send,
  Info,
} from 'lucide-react'
import { useStore } from '../../hooks/useStore'
import { ORDER_STATUSES } from '../../services/bookingService'
import {
  buildMailtoUrl,
  buildOrderEmailPreview,
  isValidEmail,
  sendOrderEmailNotification,
} from '../../services/emailService'
import { buildCustomerWhatsAppUrl } from '../../services/whatsappService'
import { SITE_CONFIG } from '../../data/siteConfig'
import { getUnitPrice } from '../../data/products'
import AdminModal from './AdminModal'

const STATUS_STYLES = {
  'Pending Shop Confirmation': 'bg-gold-100 text-gold-600 border-gold-500/35',
  Confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
  'Ready for Pickup': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Completed: 'bg-forest-50 text-forest-800 border-forest-600/25',
  Cancelled: 'bg-red-50 text-red-700 border-red-200',
}

const NOTIFIABLE_STATUSES = new Set(['Confirmed', 'Ready for Pickup', 'Completed', 'Cancelled'])

function exportOrdersCsv(orders) {
  const header = [
    'Reference',
    'Date',
    'Customer',
    'Mobile',
    'Email',
    'Pickup Date',
    'Pickup Time',
    'Items',
    'Qty',
    'Estimated Total',
    'Confirmed Total',
    'Status',
    'Email Sent',
    'Instructions',
    'Shop Note',
  ]
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = orders.map((o) => [
    o.reference,
    o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '',
    o.customerName,
    o.mobile,
    o.email || '',
    o.preferredDate,
    o.preferredTime,
    (o.items || []).map((i) => `${i.name} (${i.quantity} ${i.unit})`).join('; '),
    o.totalSummaryText,
    Math.round(o.estimatedTotal ?? 0),
    o.confirmedTotal ?? '',
    o.status,
    o.emailNotifiedAt ? new Date(o.emailNotifiedAt).toLocaleString('en-IN') : '',
    o.instructions || '',
    o.shopNote || '',
  ])
  const csv = [header, ...rows].map((row) => row.map(escape).join(',')).join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `bismi-orders-${new Date().toISOString().slice(0, 10)}.csv`
  a.click()
  URL.revokeObjectURL(url)
}

export default function AdminOrdersTab({ onNotify }) {
  const { orders, products, addOrder, updateOrder, deleteOrder, refreshOrders } = useStore()
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const [confirmedDraft, setConfirmedDraft] = useState('')
  const [shopNoteDraft, setShopNoteDraft] = useState('')
  const [emailDraft, setEmailDraft] = useState('')
  const [newOrderOpen, setNewOrderOpen] = useState(false)
  const [emailPrompt, setEmailPrompt] = useState(null) // { order, to, subject, body, error }
  const [sendingEmail, setSendingEmail] = useState(false)
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [manual, setManual] = useState(() => ({
    customerName: '',
    mobile: '',
    email: '',
    productId: products[0]?.id || 'goat-meat',
    unit: products[0]?.unit || 'Kg',
    quantity: 1,
    preferredDate: new Date().toISOString().slice(0, 10),
    preferredTime: '7:30 AM – 9:00 AM',
    instructions: '',
    status: 'Confirmed',
  }))

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase()
    return orders.filter((order) => {
      if (statusFilter !== 'All' && order.status !== statusFilter) return false
      if (!q) return true
      return (
        order.reference?.toLowerCase().includes(q) ||
        order.customerName?.toLowerCase().includes(q) ||
        order.mobile?.toLowerCase().includes(q) ||
        order.email?.toLowerCase().includes(q)
      )
    })
  }, [orders, search, statusFilter])

  const openEmailPrompt = (orderSnapshot, error = '') => {
    const { subject, body } = buildOrderEmailPreview(orderSnapshot)
    setCopiedMsg(false)
    setEmailPrompt({
      order: orderSnapshot,
      to: orderSnapshot.email || '',
      subject,
      body,
      error,
    })
  }

  const triggerOrderEmail = async (updatedOrder, overrideEmail) => {
    const targetEmail = String(overrideEmail ?? updatedOrder.email ?? '').trim()
    if (!targetEmail || !isValidEmail(targetEmail)) {
      onNotify(
        `Order ${updatedOrder.reference} marked as ${updatedOrder.status}. No email address provided.`
      )
      return
    }

    setSendingEmail(true)
    const apiResult = await sendOrderEmailNotification(updatedOrder, targetEmail)
    setSendingEmail(false)

    if (apiResult.sent) {
      const nowIso = new Date().toISOString()
      const patch = {
        email: targetEmail,
        emailNotifiedAt: nowIso,
        emailNotifiedStatus: updatedOrder.status,
      }
      await updateOrder(updatedOrder.reference, patch).catch(() => {})
      if (selectedOrder?.reference === updatedOrder.reference) {
        setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
      }
      onNotify(`Confirmation email sent automatically to ${targetEmail}!`)
      return
    }

    if (apiResult.mode === 'fallback' && apiResult.error) {
      onNotify(`Auto email failed (${apiResult.error}). Opening email preview.`, 'error')
      openEmailPrompt({ ...updatedOrder, email: targetEmail }, apiResult.error)
      return
    }

    openEmailPrompt({ ...updatedOrder, email: targetEmail })
  }

  const openDetails = (order) => {
    setSelectedOrder(order)
    setConfirmedDraft(
      order.confirmedTotal != null
        ? String(order.confirmedTotal)
        : String(Math.round(order.estimatedTotal ?? 0))
    )
    setShopNoteDraft(order.shopNote || '')
    setEmailDraft(order.email || '')
  }

  const handleStatusChange = async (reference, newStatus) => {
    const baseOrder =
      (selectedOrder?.reference === reference ? selectedOrder : null) ||
      orders.find((o) => o.reference === reference)

    const patch = { status: newStatus }
    if (newStatus === 'Confirmed' && !baseOrder?.confirmedAt) {
      patch.confirmedAt = new Date().toISOString()
    }
    let updatedOrder = baseOrder ? { ...baseOrder, ...patch } : null
    try {
      const saved = await updateOrder(reference, patch)
      updatedOrder = saved || updatedOrder
    } catch (err) {
      onNotify(err.message || 'Could not update order status.', 'error')
      return
    }

    if (selectedOrder?.reference === reference) {
      setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
    }

    if (updatedOrder && NOTIFIABLE_STATUSES.has(newStatus)) {
      await triggerOrderEmail(updatedOrder)
    } else {
      onNotify(`Order ${reference} marked as ${newStatus}.`)
    }
  }

  const handleSendEmailFromModal = async () => {
    if (!emailPrompt) return
    const targetEmail = emailPrompt.to.trim()
    if (!isValidEmail(targetEmail)) {
      onNotify('Please enter a valid recipient email address.', 'error')
      return
    }

    setSendingEmail(true)
    const apiResult = await sendOrderEmailNotification(emailPrompt.order, targetEmail)
    setSendingEmail(false)

    if (apiResult.sent) {
      const nowIso = new Date().toISOString()
      const patch = {
        email: targetEmail,
        emailNotifiedAt: nowIso,
        emailNotifiedStatus: emailPrompt.order.status,
      }
      await updateOrder(emailPrompt.order.reference, patch).catch(() => {})
      if (selectedOrder?.reference === emailPrompt.order.reference) {
        setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
        setEmailDraft(targetEmail)
      }
      setEmailPrompt(null)
      onNotify(`Confirmation email sent to ${targetEmail}!`)
      return
    }

    if (apiResult.mode === 'fallback' && apiResult.error) {
      setEmailPrompt((prev) => (prev ? { ...prev, error: apiResult.error } : prev))
      onNotify(`Auto-send failed: ${apiResult.error}`, 'error')
      return
    }

    setEmailPrompt((prev) =>
      prev
        ? {
            ...prev,
            error: 'Could not send email automatically. Use "Open Email App" or "Copy Message".',
          }
        : prev
    )
  }

  const handleMarkMailtoOpened = async () => {
    if (!emailPrompt) return
    const patch = {
      email: emailPrompt.to.trim() || emailPrompt.order.email,
      emailNotifiedAt: new Date().toISOString(),
      emailNotifiedStatus: emailPrompt.order.status,
    }
    await updateOrder(emailPrompt.order.reference, patch).catch(() => {})
    if (selectedOrder?.reference === emailPrompt.order.reference) {
      setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
    }
    onNotify(`Opened email app for ${emailPrompt.to}.`)
  }

  const handleCopyEmailBody = async () => {
    if (!emailPrompt) return
    try {
      await navigator.clipboard.writeText(`${emailPrompt.subject}\n\n${emailPrompt.body}`)
      setCopiedMsg(true)
      window.setTimeout(() => setCopiedMsg(false), 2000)
    } catch {
      onNotify('Could not copy automatically — please select and copy the text.', 'error')
    }
  }

  const handleSaveOrderDetails = async (e) => {
    e.preventDefault()
    if (!selectedOrder) return
    const num = confirmedDraft === '' ? null : Number(confirmedDraft)
    if (num !== null && (Number.isNaN(num) || num < 0)) {
      onNotify('Enter a valid confirmed price.', 'error')
      return
    }
    const cleanEmail = emailDraft.trim()
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      onNotify('Enter a valid email address or leave it blank.', 'error')
      return
    }
    const patch = {
      confirmedTotal: num,
      shopNote: shopNoteDraft.trim(),
      email: cleanEmail,
    }
    try {
      const updated = await updateOrder(selectedOrder.reference, patch)
      setSelectedOrder((prev) => (prev ? { ...prev, ...(updated || patch) } : prev))
      onNotify(`Saved details for ${selectedOrder.reference}.`)
    } catch (err) {
      onNotify(err.message || 'Could not save order update.', 'error')
    }
  }

  const handleDelete = async (order) => {
    if (!window.confirm(`Delete order ${order.reference} for ${order.customerName}?`)) return
    try {
      await deleteOrder(order.reference)
      if (selectedOrder?.reference === order.reference) setSelectedOrder(null)
      if (emailPrompt?.order?.reference === order.reference) setEmailPrompt(null)
      onNotify(`Deleted order ${order.reference}.`)
    } catch (err) {
      onNotify(err.message || 'Could not delete order.', 'error')
    }
  }

  const handleManualOrder = async (e) => {
    e.preventDefault()
    const product = products.find((p) => p.id === manual.productId) || products[0]
    const qty = Number(manual.quantity)
    const cleanEmail = manual.email.trim()
    if (!manual.customerName.trim() || !/^[6-9]\d{9}$/.test(manual.mobile.trim()) || !qty || qty <= 0) {
      onNotify('Enter customer name, valid 10-digit mobile, and quantity > 0.', 'error')
      return
    }
    if (cleanEmail && !isValidEmail(cleanEmail)) {
      onNotify('Enter a valid email address or leave it blank.', 'error')
      return
    }
    const unitPrice = getUnitPrice(product, manual.unit)
    const lineTotal = unitPrice * qty
    let created
    try {
      created = await addOrder({
        customerName: manual.customerName.trim(),
        mobile: manual.mobile.trim(),
        whatsappNumber: manual.mobile.trim(),
        email: cleanEmail,
        preferredDate: manual.preferredDate,
        preferredTime: manual.preferredTime,
        instructions: manual.instructions.trim(),
        status: manual.status,
        source: 'Manual / Phone Order',
        items: [
          {
            productId: product.id,
            name: product.name,
            quantity: qty,
            unit: manual.unit,
            unitPrice,
            lineTotal,
          },
        ],
        totalSummaryText: `${qty} ${manual.unit}`,
        estimatedTotal: lineTotal,
        confirmedTotal: lineTotal,
      })
    } catch (err) {
      onNotify(err.message || 'Could not add manual order.', 'error')
      return
    }
    setNewOrderOpen(false)
    setManual((p) => ({
      ...p,
      customerName: '',
      mobile: '',
      email: '',
      quantity: 1,
      instructions: '',
    }))
    onNotify(`Added manual order ${created.reference}.`)

    if (created.email && NOTIFIABLE_STATUSES.has(created.status)) {
      await triggerOrderEmail(created)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-forest-900">Order Management</h2>
          <p className="text-sm text-ink-700">
            Track bookings, confirm daily prices, and send automatic email confirmations.
          </p>
        </div>
        <div className="flex flex-wrap shrink-0 gap-2 lg:flex-nowrap">
          <button
            type="button"
            onClick={async () => {
              await refreshOrders()
              onNotify('Orders refreshed from MongoDB.')
            }}
            className="btn-outline whitespace-nowrap !px-3.5 !py-2 !text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          {orders.length > 0 && (
            <button
              type="button"
              onClick={() => exportOrdersCsv(filtered)}
              className="btn-outline whitespace-nowrap !px-3.5 !py-2 !text-xs"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
          )}
          <button
            type="button"
            onClick={() => setNewOrderOpen(true)}
            className="btn-gold whitespace-nowrap !px-4 !py-2 !text-xs"
          >
            <Plus className="h-4 w-4" />
            Add Manual Order
          </button>
        </div>
      </div>

      {/* Search & Status Filter */}
      <div className="surface-card p-4 space-y-3">
        <div className="relative">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by booking reference (BMS-...), customer name, mobile, or email..."
            className="field-input !pl-10 !py-2.5"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          {['All', ...ORDER_STATUSES].map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setStatusFilter(status)}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition-colors ${
                statusFilter === status
                  ? 'bg-forest-900 text-cream-50'
                  : 'border border-cream-300 bg-white text-ink-700 hover:border-forest-700'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {/* Orders Table */}
      <div className="surface-card overflow-hidden">
        {filtered.length === 0 ? (
          <div className="px-6 py-12 text-center text-sm text-ink-500">
            {orders.length === 0
              ? 'No orders yet. Submit a test booking on /booking or click "Add Manual Order".'
              : 'No orders match your current search or filter.'}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[840px] text-left text-sm">
              <thead className="bg-forest-900 text-cream-50 text-xs uppercase tracking-wider">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Reference</th>
                  <th className="px-4 py-3.5 font-semibold">Customer</th>
                  <th className="px-4 py-3.5 font-semibold">Items</th>
                  <th className="px-4 py-3.5 font-semibold">Pickup</th>
                  <th className="px-4 py-3.5 font-semibold">Amount</th>
                  <th className="px-4 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 bg-white">
                {filtered.map((order) => (
                  <tr key={order.reference} className="hover:bg-cream-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-mono text-xs font-bold text-forest-900">
                        {order.reference}
                      </p>
                      <p className="text-[11px] text-ink-400">
                        {order.source === 'Manual / Phone Order' ? 'Manual' : 'Online'}
                      </p>
                    </td>
                    <td className="px-4 py-3.5">
                      <p className="font-semibold text-ink-900">{order.customerName}</p>
                      <p className="text-xs text-ink-500">{order.mobile}</p>
                      {order.email ? (
                        <p className="text-[11px] text-forest-800 truncate max-w-[180px]">
                          {order.email}
                        </p>
                      ) : (
                        <p className="text-[10px] text-ink-400">No email</p>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-700">
                      <p className="font-semibold text-forest-900">{order.totalSummaryText}</p>
                      <p className="truncate max-w-[180px] text-ink-500">
                        {(order.items || []).map((i) => i.name).join(', ')}
                      </p>
                    </td>
                    <td className="px-4 py-3.5 text-xs text-ink-700">
                      <p className="font-medium text-ink-900">{order.preferredDate}</p>
                      <p className="text-ink-500">{order.preferredTime}</p>
                    </td>
                    <td className="px-4 py-3.5 font-bold text-forest-900">
                      {SITE_CONFIG.currencySymbol}
                      {Math.round(order.confirmedTotal ?? order.estimatedTotal ?? 0).toLocaleString('en-IN')}
                      {order.confirmedTotal != null && (
                        <span className="block text-[10px] font-medium text-forest-700">
                          Confirmed
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <select
                        aria-label={`Status for ${order.reference}`}
                        value={order.status}
                        disabled={sendingEmail}
                        onChange={(e) => handleStatusChange(order.reference, e.target.value)}
                        className={`rounded-full border px-2.5 py-1 text-xs font-semibold focus:outline-none ${
                          STATUS_STYLES[order.status] || 'bg-cream-100 text-ink-700 border-cream-300'
                        }`}
                      >
                        {ORDER_STATUSES.map((s) => (
                          <option key={s} value={s} className="bg-white text-ink-900">
                            {s}
                          </option>
                        ))}
                      </select>
                      {order.emailNotifiedAt && (
                        <span
                          title={`Email sent for ${order.emailNotifiedStatus || order.status} at ${new Date(
                            order.emailNotifiedAt
                          ).toLocaleString('en-IN')}`}
                          className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                        >
                          <Check className="h-3 w-3" />
                          Email Sent
                        </span>
                      )}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <a
                          href={`tel:+91${order.mobile}`}
                          aria-label={`Call ${order.customerName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cream-300 bg-white text-forest-900 hover:bg-forest-50"
                        >
                          <Phone className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openEmailPrompt(order)}
                          aria-label={`Send confirmation email to ${order.customerName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-100 text-forest-900 hover:bg-gold-200"
                        >
                          <Mail className="h-3.5 w-3.5" />
                        </button>
                        <a
                          href={buildCustomerWhatsAppUrl(order)}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Manual WhatsApp chat with ${order.customerName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cream-300 bg-white text-emerald-700 hover:bg-emerald-50"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </a>
                        <button
                          type="button"
                          onClick={() => openDetails(order)}
                          aria-label={`View details for ${order.reference}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cream-300 bg-white text-forest-900 hover:bg-forest-900 hover:text-cream-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(order)}
                          aria-label={`Delete ${order.reference}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Order Detail & Confirm Modal */}
      <AdminModal
        open={Boolean(selectedOrder)}
        title={selectedOrder ? `Order ${selectedOrder.reference}` : 'Order Details'}
        subtitle={
          selectedOrder ? `${selectedOrder.customerName} • ${selectedOrder.mobile}` : ''
        }
        onClose={() => setSelectedOrder(null)}
      >
        {selectedOrder && (
          <div className="space-y-5">
            <div className="grid grid-cols-1 gap-3 rounded-xl bg-cream-50 border border-cream-200 p-4 text-sm sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-500">Customer</p>
                <p className="font-semibold text-forest-900">{selectedOrder.customerName}</p>
                <p className="text-ink-700">{selectedOrder.mobile}</p>
                {selectedOrder.whatsappNumber && (
                  <p className="text-xs text-ink-500">WA: {selectedOrder.whatsappNumber}</p>
                )}
                {selectedOrder.email && (
                  <p className="text-xs text-forest-800">{selectedOrder.email}</p>
                )}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-500">Pickup Slot</p>
                <p className="font-semibold text-forest-900">{selectedOrder.preferredDate}</p>
                <p className="text-ink-700">{selectedOrder.preferredTime}</p>
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-ink-500 mb-2">
                Ordered Items
              </h4>
              <div className="divide-y divide-cream-200 rounded-xl border border-cream-200">
                {(selectedOrder.items || []).map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="flex justify-between px-4 py-2.5 text-sm">
                    <span>
                      <strong className="text-forest-900">{item.name}</strong> — {item.quantity}{' '}
                      {item.unit}
                    </span>
                    <span className="font-semibold text-forest-900">
                      {SITE_CONFIG.currencySymbol}
                      {Math.round(item.lineTotal).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
                <div className="flex justify-between bg-cream-50 px-4 py-2.5 text-sm font-bold text-forest-900 rounded-b-xl">
                  <span>Estimated Total ({selectedOrder.totalSummaryText})</span>
                  <span>
                    {SITE_CONFIG.currencySymbol}
                    {Math.round(selectedOrder.estimatedTotal ?? 0).toLocaleString('en-IN')}
                  </span>
                </div>
              </div>
            </div>

            {selectedOrder.instructions && (
              <div className="rounded-xl bg-cream-50 border border-cream-200 p-3 text-xs text-ink-700">
                <strong className="text-forest-900">Customer Instructions:</strong>{' '}
                {selectedOrder.instructions}
              </div>
            )}

            <form onSubmit={handleSaveOrderDetails} className="space-y-4 border-t border-cream-200 pt-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="field-label">Order Status</label>
                  <select
                    value={selectedOrder.status}
                    disabled={sendingEmail}
                    onChange={(e) => handleStatusChange(selectedOrder.reference, e.target.value)}
                    className="field-input"
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="field-label">
                    Confirmed Final Amount ({SITE_CONFIG.currencySymbol})
                  </label>
                  <input
                    type="number"
                    min="0"
                    value={confirmedDraft}
                    onChange={(e) => setConfirmedDraft(e.target.value)}
                    className="field-input"
                  />
                </div>
              </div>
              <div>
                <label className="field-label">
                  Customer Email <span className="text-ink-400 font-normal normal-case">(optional)</span>
                </label>
                <input
                  type="email"
                  value={emailDraft}
                  onChange={(e) => setEmailDraft(e.target.value)}
                  placeholder="customer@example.com"
                  className="field-input"
                />
                <p className="mt-1 text-[11px] font-medium text-forest-800">
                  Email is best for notifications.
                </p>
              </div>
              <div>
                <label className="field-label">Shop Note (included in email notification)</label>
                <textarea
                  rows={2}
                  value={shopNoteDraft}
                  onChange={(e) => setShopNoteDraft(e.target.value)}
                  placeholder="e.g. Ready for pickup by 8:00 AM, packed liver separately."
                  className="field-input resize-y"
                />
              </div>

              <div className="flex flex-col gap-2.5 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  onClick={() =>
                    openEmailPrompt({
                      ...selectedOrder,
                      email: emailDraft.trim(),
                      confirmedTotal:
                        confirmedDraft !== '' ? Number(confirmedDraft) : selectedOrder.estimatedTotal,
                      shopNote: shopNoteDraft.trim(),
                    })
                  }
                  className="btn-gold !text-xs"
                >
                  <Mail className="h-4 w-4" />
                  Send Email Confirmation
                </button>
                <button type="submit" className="btn-primary !text-xs">
                  Save Order Update
                </button>
              </div>
            </form>
          </div>
        )}
      </AdminModal>

      {/* Add Manual Order Modal */}
      <AdminModal
        open={newOrderOpen}
        title="Add Walk-In / Phone Order"
        subtitle="Record an order taken by call or in store."
        onClose={() => setNewOrderOpen(false)}
      >
        <form onSubmit={handleManualOrder} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">Customer Name *</label>
              <input
                type="text"
                required
                value={manual.customerName}
                onChange={(e) => setManual((p) => ({ ...p, customerName: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Mobile Number *</label>
              <input
                type="tel"
                required
                placeholder="10-digit number"
                value={manual.mobile}
                onChange={(e) => setManual((p) => ({ ...p, mobile: e.target.value }))}
                className="field-input"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="field-label">
                Email Address <span className="text-ink-400 font-normal normal-case">(optional)</span>
              </label>
              <input
                type="email"
                placeholder="customer@example.com"
                value={manual.email}
                onChange={(e) => setManual((p) => ({ ...p, email: e.target.value }))}
                className="field-input"
              />
              <p className="mt-1 text-[11px] font-medium text-forest-800">
                Email is best for notifications — add it to send automatic order confirmation.
              </p>
            </div>
            <div>
              <label className="field-label">Meat Cut</label>
              <select
                value={manual.productId}
                onChange={(e) => {
                  const found = products.find((x) => x.id === e.target.value)
                  setManual((p) => ({
                    ...p,
                    productId: e.target.value,
                    unit: found?.unit || 'Kg',
                  }))
                }}
                className="field-input"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({SITE_CONFIG.currencySymbol}
                    {p.pricePerUnit}/{p.unit})
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="field-label">Qty</label>
                <input
                  type="number"
                  min={manual.unit === 'Kg' ? 0.5 : 1}
                  step={manual.unit === 'Kg' ? 0.5 : 1}
                  value={manual.quantity}
                  onChange={(e) => setManual((p) => ({ ...p, quantity: e.target.value }))}
                  className="field-input"
                />
              </div>
              <div>
                <label className="field-label">Unit</label>
                <select
                  value={manual.unit}
                  onChange={(e) => setManual((p) => ({ ...p, unit: e.target.value }))}
                  className="field-input"
                >
                  <option value="Kg">Kg</option>
                  <option value="Pieces">Pieces</option>
                </select>
              </div>
            </div>
            <div>
              <label className="field-label">Pickup Date</label>
              <input
                type="date"
                value={manual.preferredDate}
                onChange={(e) => setManual((p) => ({ ...p, preferredDate: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Initial Status</label>
              <select
                value={manual.status}
                onChange={(e) => setManual((p) => ({ ...p, status: e.target.value }))}
                className="field-input"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="field-label">Instructions</label>
            <textarea
              rows={2}
              value={manual.instructions}
              onChange={(e) => setManual((p) => ({ ...p, instructions: e.target.value }))}
              className="field-input resize-y"
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-cream-200 pt-4">
            <button type="button" onClick={() => setNewOrderOpen(false)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              Create Order
            </button>
          </div>
        </form>
      </AdminModal>

      {/* Email Confirmation Modal (send via backend SMTP or mailto fallback) */}
      <AdminModal
        open={Boolean(emailPrompt)}
        title="Send Order Confirmation Email"
        subtitle={
          emailPrompt
            ? `${emailPrompt.order.reference} • ${emailPrompt.order.customerName} • Status: ${emailPrompt.order.status}`
            : ''
        }
        onClose={() => setEmailPrompt(null)}
        maxWidth="max-w-xl"
      >
        {emailPrompt && (
          <div className="space-y-4">
            {emailPrompt.error && (
              <div className="flex items-start gap-2 rounded-xl border border-gold-500/40 bg-gold-100/70 p-3 text-xs text-ink-900">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-gold-600" />
                <span>{emailPrompt.error}</span>
              </div>
            )}

            <div>
              <label htmlFor="email-recipient" className="field-label">
                Customer Email Address
              </label>
              <input
                id="email-recipient"
                type="email"
                value={emailPrompt.to}
                onChange={(e) =>
                  setEmailPrompt((prev) => (prev ? { ...prev, to: e.target.value } : prev))
                }
                placeholder="customer@example.com"
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="email-subject" className="field-label">
                Subject
              </label>
              <input
                id="email-subject"
                type="text"
                value={emailPrompt.subject}
                onChange={(e) =>
                  setEmailPrompt((prev) => (prev ? { ...prev, subject: e.target.value } : prev))
                }
                className="field-input"
              />
            </div>

            <div>
              <label htmlFor="email-body" className="field-label">
                Message Preview
              </label>
              <textarea
                id="email-body"
                rows={9}
                value={emailPrompt.body}
                onChange={(e) =>
                  setEmailPrompt((prev) => (prev ? { ...prev, body: e.target.value } : prev))
                }
                className="field-input resize-y font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="flex flex-col gap-2.5 border-t border-cream-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleCopyEmailBody}
                className="btn-outline !text-xs"
              >
                {copiedMsg ? (
                  <>
                    <Check className="h-4 w-4 text-emerald-700" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy className="h-4 w-4" />
                    Copy Message
                  </>
                )}
              </button>

              <div className="flex flex-wrap gap-2">
                <a
                  href={buildMailtoUrl(emailPrompt.to, emailPrompt.subject, emailPrompt.body)}
                  onClick={handleMarkMailtoOpened}
                  className="btn-outline !text-xs"
                >
                  <Mail className="h-4 w-4" />
                  Open Email App
                </a>
                <button
                  type="button"
                  disabled={sendingEmail}
                  onClick={handleSendEmailFromModal}
                  className="btn-gold !text-xs"
                >
                  <Send className="h-4 w-4" />
                  {sendingEmail ? 'Sending...' : 'Send Email Now'}
                </button>
              </div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}
