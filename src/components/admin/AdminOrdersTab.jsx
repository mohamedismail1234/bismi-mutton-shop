import { useMemo, useState } from 'react'
import {
  Search,
  Phone,
  MessageCircle,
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
  buildCustomerOrderMessage,
  buildCustomerWhatsAppUrl,
  normalizeIndianWhatsApp,
  sendAutomatedWhatsAppNotification,
} from '../../services/whatsappService'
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
  const header = ['Reference', 'Date', 'Customer', 'Mobile', 'Pickup Date', 'Pickup Time', 'Items', 'Qty', 'Estimated Total', 'Confirmed Total', 'Status', 'Instructions', 'Shop Note']
  const escape = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const rows = orders.map((o) => [
    o.reference,
    o.createdAt ? new Date(o.createdAt).toLocaleString('en-IN') : '',
    o.customerName,
    o.mobile,
    o.preferredDate,
    o.preferredTime,
    (o.items || []).map((i) => `${i.name} (${i.quantity} ${i.unit})`).join('; '),
    o.totalSummaryText,
    Math.round(o.estimatedTotal ?? 0),
    o.confirmedTotal ?? '',
    o.status,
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
  const [newOrderOpen, setNewOrderOpen] = useState(false)
  const [waPrompt, setWaPrompt] = useState(null) // { order, phone, message }
  const [copiedMsg, setCopiedMsg] = useState(false)
  const [manual, setManual] = useState(() => ({
    customerName: '',
    mobile: '',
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
        order.mobile?.toLowerCase().includes(q)
      )
    })
  }, [orders, search, statusFilter])

  const openWhatsAppPrompt = (orderSnapshot) => {
    const message = buildCustomerOrderMessage(orderSnapshot)
    const phone = String(orderSnapshot.whatsappNumber || orderSnapshot.mobile || '').replace(/\D/g, '')
    setCopiedMsg(false)
    setWaPrompt({
      order: orderSnapshot,
      phone,
      message,
    })
  }

  const triggerOrderNotification = async (updatedOrder) => {
    const message = buildCustomerOrderMessage(updatedOrder)
    const apiResult = await sendAutomatedWhatsAppNotification(updatedOrder, message)
    if (apiResult.sent) {
      const nowIso = new Date().toISOString()
      const patch = {
        whatsappNotifiedAt: nowIso,
        whatsappNotifiedStatus: updatedOrder.status,
        whatsappDeliveryMode: 'api',
      }
      updateOrder(updatedOrder.reference, patch)
      if (selectedOrder?.reference === updatedOrder.reference) {
        setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
      }
      onNotify(
        `WhatsApp ${updatedOrder.status} message sent automatically to ${updatedOrder.mobile}!`
      )
      return
    }
    if (apiResult.mode === 'fallback' && apiResult.error) {
      onNotify(`Auto-send unavailable (${apiResult.error}). Opening manual WhatsApp.`, 'error')
    }
    // No backend WhatsApp API configured (or fallback) — open instant pre-filled modal
    openWhatsAppPrompt(updatedOrder)
  }

  const openDetails = (order) => {
    setSelectedOrder(order)
    setConfirmedDraft(
      order.confirmedTotal != null ? String(order.confirmedTotal) : String(Math.round(order.estimatedTotal ?? 0))
    )
    setShopNoteDraft(order.shopNote || '')
  }

  const handleStatusChange = async (reference, newStatus) => {
    const baseOrder =
      (selectedOrder?.reference === reference ? selectedOrder : null) ||
      orders.find((o) => o.reference === reference)

    const patch = { status: newStatus }
    if (newStatus === 'Confirmed' && !baseOrder?.confirmedAt) {
      patch.confirmedAt = new Date().toISOString()
    }
    updateOrder(reference, patch)

    const updatedOrder = baseOrder ? { ...baseOrder, ...patch } : null
    if (selectedOrder?.reference === reference) {
      setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
    }
    onNotify(`Order ${reference} marked as ${newStatus}.`)

    if (updatedOrder && NOTIFIABLE_STATUSES.has(newStatus)) {
      await triggerOrderNotification(updatedOrder)
    }
  }

  const handleMarkWaSent = () => {
    if (!waPrompt) return
    const nowIso = new Date().toISOString()
    const patch = {
      whatsappNotifiedAt: nowIso,
      whatsappNotifiedStatus: waPrompt.order.status,
    }
    updateOrder(waPrompt.order.reference, patch)
    if (selectedOrder?.reference === waPrompt.order.reference) {
      setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
    }
    onNotify(`Opened WhatsApp for ${waPrompt.order.customerName} (${waPrompt.order.reference}).`)
  }

  const handleCopyWaMessage = async () => {
    if (!waPrompt) return
    try {
      await navigator.clipboard.writeText(waPrompt.message)
      setCopiedMsg(true)
      window.setTimeout(() => setCopiedMsg(false), 2000)
    } catch {
      onNotify('Could not copy automatically — please select and copy the text.', 'error')
    }
  }

  const handleSaveOrderDetails = (e) => {
    e.preventDefault()
    if (!selectedOrder) return
    const num = confirmedDraft === '' ? null : Number(confirmedDraft)
    if (num !== null && (Number.isNaN(num) || num < 0)) {
      onNotify('Enter a valid confirmed price.', 'error')
      return
    }
    const patch = {
      confirmedTotal: num,
      shopNote: shopNoteDraft.trim(),
    }
    updateOrder(selectedOrder.reference, patch)
    setSelectedOrder((prev) => (prev ? { ...prev, ...patch } : prev))
    onNotify(`Saved details for ${selectedOrder.reference}.`)
  }

  const handleDelete = (order) => {
    if (!window.confirm(`Delete order ${order.reference} for ${order.customerName}?`)) return
    deleteOrder(order.reference)
    if (selectedOrder?.reference === order.reference) setSelectedOrder(null)
    if (waPrompt?.order?.reference === order.reference) setWaPrompt(null)
    onNotify(`Deleted order ${order.reference}.`)
  }

  const handleManualOrder = async (e) => {
    e.preventDefault()
    const product = products.find((p) => p.id === manual.productId) || products[0]
    const qty = Number(manual.quantity)
    if (!manual.customerName.trim() || !/^[6-9]\d{9}$/.test(manual.mobile.trim()) || !qty || qty <= 0) {
      onNotify('Enter customer name, valid 10-digit mobile, and quantity > 0.', 'error')
      return
    }
    const unitPrice = getUnitPrice(product, manual.unit)
    const lineTotal = unitPrice * qty
    const created = addOrder({
      customerName: manual.customerName.trim(),
      mobile: manual.mobile.trim(),
      whatsappNumber: manual.mobile.trim(),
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
    setNewOrderOpen(false)
    setManual((p) => ({ ...p, customerName: '', mobile: '', quantity: 1, instructions: '' }))
    onNotify(`Added manual order ${created.reference}.`)

    if (NOTIFIABLE_STATUSES.has(created.status)) {
      await triggerOrderNotification(created)
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-forest-900">Order Management</h2>
          <p className="text-sm text-ink-700">
            Track online booking requests, confirm daily prices, update status, and message customers.
          </p>
        </div>
        <div className="flex flex-wrap shrink-0 gap-2 lg:flex-nowrap">
          <button
            type="button"
            onClick={() => {
              refreshOrders()
              onNotify('Orders refreshed.')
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
          <button type="button" onClick={() => setNewOrderOpen(true)} className="btn-gold whitespace-nowrap !px-4 !py-2 !text-xs">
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
            placeholder="Search by booking reference (BMS-...), customer name, or mobile..."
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
            <table className="w-full min-w-[820px] text-left text-sm">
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
                      {order.whatsappNotifiedAt && (
                        <span
                          title={`WhatsApp opened for ${order.whatsappNotifiedStatus || order.status} at ${new Date(
                            order.whatsappNotifiedAt
                          ).toLocaleString('en-IN')}`}
                          className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700"
                        >
                          <Check className="h-3 w-3" />
                          WA Sent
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
                          onClick={() => openWhatsAppPrompt(order)}
                          aria-label={`Send WhatsApp notification to ${order.customerName}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-gold-500/40 bg-gold-100 text-forest-900 hover:bg-gold-200"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                        </button>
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
          selectedOrder
            ? `${selectedOrder.customerName} • ${selectedOrder.mobile}`
            : ''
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
                <label className="field-label">Shop Note (included in WhatsApp message)</label>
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
                    openWhatsAppPrompt({
                      ...selectedOrder,
                      confirmedTotal:
                        confirmedDraft !== '' ? Number(confirmedDraft) : selectedOrder.estimatedTotal,
                      shopNote: shopNoteDraft.trim(),
                    })
                  }
                  className="btn-gold !text-xs"
                >
                  <MessageCircle className="h-4 w-4" />
                  Send Status on WhatsApp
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

      {/* Instant WhatsApp Notification Modal (opens automatically when status becomes Confirmed / Ready / Completed / Cancelled) */}
      <AdminModal
        open={Boolean(waPrompt)}
        title={
          waPrompt?.order?.status === 'Confirmed'
            ? 'Order Confirmed — Notify Customer on WhatsApp'
            : 'Send WhatsApp Notification'
        }
        subtitle={
          waPrompt
            ? `${waPrompt.order.reference} • ${waPrompt.order.customerName} • Status: ${waPrompt.order.status}`
            : ''
        }
        onClose={() => setWaPrompt(null)}
        maxWidth="max-w-xl"
      >
        {waPrompt && (
          <div className="space-y-4">
            <div>
              <label htmlFor="wa-recipient" className="field-label">
                Customer WhatsApp / Mobile Number
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="wa-recipient"
                  type="tel"
                  value={waPrompt.phone}
                  onChange={(e) =>
                    setWaPrompt((prev) => (prev ? { ...prev, phone: e.target.value } : prev))
                  }
                  placeholder="10-digit mobile number"
                  className="field-input"
                />
                <span className="shrink-0 rounded-xl border border-cream-300 bg-cream-50 px-3 py-3 text-xs font-semibold text-ink-700">
                  +{normalizeIndianWhatsApp(waPrompt.phone) || '91'}
                </span>
              </div>
            </div>

            <div>
              <label htmlFor="wa-message" className="field-label">
                Message Preview (Editable)
              </label>
              <textarea
                id="wa-message"
                rows={10}
                value={waPrompt.message}
                onChange={(e) =>
                  setWaPrompt((prev) => (prev ? { ...prev, message: e.target.value } : prev))
                }
                className="field-input resize-y font-mono text-xs leading-relaxed"
              />
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-gold-500/35 bg-gold-100/60 p-3 text-xs leading-relaxed text-ink-700">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-gold-600" />
              <p>
                Tapping <strong>Send on WhatsApp</strong> opens WhatsApp pre-filled to the
                customer&apos;s number — tap <strong>Send</strong> inside WhatsApp to deliver. (For
                silent background sending, configure a WhatsApp Business Cloud API backend webhook.)
              </p>
            </div>

            <div className="flex flex-col gap-2.5 border-t border-cream-200 pt-4 sm:flex-row sm:items-center sm:justify-between">
              <button
                type="button"
                onClick={handleCopyWaMessage}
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

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setWaPrompt(null)}
                  className="btn-outline !text-xs"
                >
                  Close
                </button>
                <a
                  href={buildCustomerWhatsAppUrl(waPrompt.order, waPrompt.message, waPrompt.phone)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleMarkWaSent}
                  className="btn-gold !text-xs"
                >
                  <Send className="h-4 w-4" />
                  Send on WhatsApp Now
                </a>
              </div>
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}
