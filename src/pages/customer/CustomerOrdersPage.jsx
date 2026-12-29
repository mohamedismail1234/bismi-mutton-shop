import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router-dom'
import {
  Eye,
  FileText,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingBag,
  XCircle,
} from 'lucide-react'
import { useCustomerAuth } from '../../hooks/useCustomerAuth'
import { useStore } from '../../hooks/useStore'
import { SITE_CONFIG } from '../../data/siteConfig'
import {
  cancelCustomerOrder,
  fetchCustomerOrderDetail,
  fetchCustomerOrders,
} from '../../services/customerService'
import OrderStatusBadge from '../../components/customer/OrderStatusBadge'
import OrderTracker from '../../components/customer/OrderTracker'
import DashboardModal from '../../components/customer/DashboardModal'
import ConfirmDialog from '../../components/customer/ConfirmDialog'
import OrderInvoiceModal from '../../components/customer/OrderInvoiceModal'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const ORDER_FILTERS = [
  { id: 'all', label: 'All Orders' },
  { id: 'pending', label: 'Pending' },
  { id: 'processing', label: 'Processing' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
]

function formatDate(iso) {
  if (!iso) return '-'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

export default function CustomerOrdersPage() {
  useDocumentTitle('My Orders', 'Track, reorder, cancel, and print invoices for your BISMI MUTTON SHOP orders.')
  const { notify } = useOutletContext() || {}
  const { customer } = useCustomerAuth()
  const { products } = useStore()
  const navigate = useNavigate()

  const [filter, setFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [orders, setOrders] = useState([])
  const [totalCount, setTotalCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const [selectedOrder, setSelectedOrder] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)
  const [invoiceOrder, setInvoiceOrder] = useState(null)
  const [cancelTarget, setCancelTarget] = useState(null)
  const [cancelling, setCancelling] = useState(false)

  const [refreshTick, setRefreshTick] = useState(0)

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => window.clearTimeout(t)
  }, [search])

  const loadOrders = useCallback(() => {
    setLoading(true)
    setError('')
    setRefreshTick((n) => n + 1)
  }, [])

  useEffect(() => {
    let active = true
    fetchCustomerOrders({ status: filter, search: debouncedSearch })
      .then((res) => {
        if (!active) return
        setOrders(res.orders || [])
        setTotalCount(res.totalCount || 0)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Unable to load orders.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [filter, debouncedSearch, refreshTick])

  const resolveProductImage = (item) => {
    if (item?.image) return item.image
    const found = products.find(
      (p) => p.id === item?.productId || p.name.toLowerCase() === String(item?.name || '').toLowerCase()
    )
    return found?.image || products[0]?.image || ''
  }

  const handleViewDetails = async (orderId) => {
    setDetailLoading(true)
    try {
      const detail = await fetchCustomerOrderDetail(orderId)
      setSelectedOrder(detail)
    } catch (err) {
      notify?.(err.message || 'Could not load order details.', 'error')
    } finally {
      setDetailLoading(false)
    }
  }

  const handleReorder = (order) => {
    navigate('/booking', {
      state: {
        reorderItems: (order.items || []).map((item) => ({
          productId: item.productId,
          unit: item.unit || 'Kg',
          quantity: item.quantity || 1,
        })),
      },
    })
  }

  const handleConfirmCancel = async (reason) => {
    if (!cancelTarget) return
    setCancelling(true)
    try {
      const updated = await cancelCustomerOrder(cancelTarget.orderId, reason)
      setOrders((prev) => prev.map((o) => (o.orderId === updated.orderId ? updated : o)))
      if (selectedOrder?.orderId === updated.orderId) setSelectedOrder(updated)
      setCancelTarget(null)
      notify?.(`Order ${updated.orderId} has been cancelled.`)
      loadOrders()
    } catch (err) {
      notify?.(err.message || 'Could not cancel this order.', 'error')
    } finally {
      setCancelling(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#4A0D16]">My Orders</h1>
          <p className="mt-0.5 text-sm text-neutral-500">
            Track live order progress, reorder your favorites, or download invoices.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={loadOrders}
            className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <Link
            to="/booking"
            className="inline-flex items-center gap-2 rounded-xl bg-[#6B1220] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#520D18]"
          >
            <ShoppingBag className="h-3.5 w-3.5 text-[#D8B970]" />
            New Order
          </Link>
        </div>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col gap-4 rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          {ORDER_FILTERS.map((tab) => {
            const active = filter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition-all ${
                  active
                    ? 'bg-[#6B1220] text-white shadow-sm'
                    : 'bg-[#F5F5F7] text-neutral-700 hover:bg-[#EFE2BD]/60 hover:text-[#4A0D16]'
                }`}
              >
                {tab.label}
              </button>
            )
          })}
        </div>

        <div className="relative w-full lg:w-64">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Order ID..."
            aria-label="Search by Order ID"
            className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] py-2 pl-10 pr-4 text-xs text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Loading Skeleton */}
      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="animate-pulse rounded-2xl border border-neutral-200 bg-white p-6 space-y-4"
            >
              <div className="flex justify-between">
                <div className="h-5 w-36 rounded bg-neutral-200" />
                <div className="h-6 w-24 rounded-full bg-neutral-200" />
              </div>
              <div className="flex gap-4">
                <div className="h-16 w-16 rounded-xl bg-neutral-200" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 rounded bg-neutral-200" />
                  <div className="h-3.5 w-32 rounded bg-neutral-100" />
                </div>
              </div>
              <div className="h-10 rounded-xl bg-neutral-100" />
            </div>
          ))}
        </div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-neutral-300 bg-white px-6 py-14 text-center">
          <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-[#6B1220]/10 text-[#6B1220]">
            <Package className="h-7 w-7" />
          </span>
          <h2 className="mt-4 font-serif text-2xl font-semibold text-[#4A0D16]">
            {totalCount === 0 ? 'No orders yet' : 'No matching orders'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-sm text-neutral-500">
            {totalCount === 0
              ? 'When you book fresh goat meat while signed in, your orders and tracking status will appear here.'
              : 'Try clearing your search or switching to All Orders.'}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            {totalCount === 0 ? (
              <Link
                to="/booking"
                className="inline-flex items-center gap-2 rounded-xl bg-[#6B1220] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#520D18]"
              >
                <ShoppingBag className="h-4 w-4 text-[#D8B970]" />
                Book Fresh Mutton
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setFilter('all')
                  setSearch('')
                }}
                className="rounded-xl border border-[#6B1220]/30 bg-white px-5 py-2.5 text-sm font-semibold text-[#6B1220] hover:bg-[#6B1220]/5"
              >
                Clear Filters
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {orders.map((order) => {
            const primaryItem = order.items?.[0] || {}
            const extraItems = Math.max(0, (order.items?.length || 0) - 1)
            const img = resolveProductImage(primaryItem)

            return (
              <article
                key={order.orderId}
                className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm transition-shadow hover:shadow-md"
              >
                {/* Top Strip */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-100 bg-[#FAFAFB] px-5 py-3.5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                    <span className="font-mono text-sm font-bold text-[#6B1220]">
                      {order.orderId}
                    </span>
                    <span className="text-neutral-500">Ordered {formatDate(order.orderDate)}</span>
                    <span className="text-neutral-500">
                      Payment: <strong className="text-neutral-800">{order.paymentStatus}</strong>
                    </span>
                  </div>
                  <OrderStatusBadge status={order.status} />
                </div>

                {/* Body */}
                <div className="p-5 space-y-5">
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-12 md:items-center">
                    <div className="flex items-center gap-4 md:col-span-5">
                      {img ? (
                        <img
                          src={img}
                          alt={primaryItem.name || 'Mutton cut'}
                          className="h-16 w-16 shrink-0 rounded-xl border border-neutral-200 object-cover"
                        />
                      ) : (
                        <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl bg-[#6B1220]/10 text-[#6B1220]">
                          <Package className="h-6 w-6" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-neutral-900">
                          {primaryItem.name || 'Fresh Mutton Order'}
                          {extraItems > 0 && (
                            <span className="ml-1.5 text-xs font-medium text-[#6B1220]">
                              +{extraItems} more
                            </span>
                          )}
                        </p>
                        <p className="mt-0.5 text-xs text-neutral-600">
                          {primaryItem.quantity} {primaryItem.unit} &times;{' '}
                          {SITE_CONFIG.currencySymbol}
                          {Number(primaryItem.unitPrice || 0).toLocaleString('en-IN')}/
                          {primaryItem.unit || 'Kg'}
                        </p>
                        <p className="mt-0.5 text-[11px] text-neutral-500">
                          {order.paymentMethod}
                        </p>
                      </div>
                    </div>

                    <div className="text-xs text-neutral-600 md:col-span-4">
                      <p className="flex items-start gap-1.5">
                        <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#C5A255]" />
                        <span className="line-clamp-2">{order.deliveryAddress}</span>
                      </p>
                    </div>

                    <div className="flex items-center justify-between md:col-span-3 md:flex-col md:items-end">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                        Total Amount
                      </span>
                      <span className="font-serif text-2xl font-bold text-[#4A0D16]">
                        {SITE_CONFIG.currencySymbol}
                        {Math.round(order.totalAmount || 0).toLocaleString('en-IN')}
                      </span>
                    </div>
                  </div>

                  {/* Visual Status Progress */}
                  <div className="rounded-xl border border-neutral-100 bg-[#FAFAFB] px-4 py-4">
                    <OrderTracker status={order.status} cancelReason={order.cancelReason} />
                  </div>

                  {/* Actions */}
                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      disabled={detailLoading}
                      onClick={() => handleViewDetails(order.orderId)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:border-[#6B1220] hover:text-[#6B1220]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </button>

                    <button
                      type="button"
                      onClick={() => setInvoiceOrder(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-neutral-800 transition-colors hover:border-[#6B1220] hover:text-[#6B1220]"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      Invoice
                    </button>

                    <button
                      type="button"
                      onClick={() => handleReorder(order)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#C5A255]/20 px-3.5 py-2 text-xs font-bold text-[#5C4412] transition-colors hover:bg-[#C5A255]/35"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      Reorder
                    </button>

                    {order.canCancel && (
                      <button
                        type="button"
                        onClick={() => setCancelTarget(order)}
                        className="ml-auto inline-flex items-center gap-1.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-100"
                      >
                        <XCircle className="h-3.5 w-3.5" />
                        Cancel Order
                      </button>
                    )}
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      )}

      {/* Order Detail Modal */}
      <DashboardModal
        open={Boolean(selectedOrder)}
        onClose={() => setSelectedOrder(null)}
        title={`Order ${selectedOrder?.orderId || ''}`}
        subtitle={selectedOrder ? `Placed on ${formatDate(selectedOrder.orderDate)}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedOrder && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <OrderStatusBadge status={selectedOrder.status} />
              <span className="text-xs text-neutral-500">
                Payment: <strong className="text-neutral-800">{selectedOrder.paymentMethod}</strong> (
                {selectedOrder.paymentStatus})
              </span>
            </div>

            <div className="rounded-xl border border-neutral-100 bg-[#FAFAFB] p-4">
              <OrderTracker
                status={selectedOrder.status}
                cancelReason={selectedOrder.cancelReason}
              />
            </div>

            <div className="divide-y divide-neutral-100 rounded-xl border border-neutral-200">
              {(selectedOrder.items || []).map((item, idx) => (
                <div key={`${item.productId}-${idx}`} className="flex items-center gap-3 p-3.5">
                  <img
                    src={resolveProductImage(item)}
                    alt={item.name}
                    className="h-12 w-12 rounded-lg border border-neutral-200 object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-neutral-900">{item.name}</p>
                    <p className="text-xs text-neutral-500">
                      {item.quantity} {item.unit} &times; {SITE_CONFIG.currencySymbol}
                      {Number(item.unitPrice || 0).toLocaleString('en-IN')}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-[#4A0D16]">
                    {SITE_CONFIG.currencySymbol}
                    {Math.round(item.lineTotal || 0).toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
              <div className="flex items-center justify-between bg-[#FAFAFB] px-4 py-3">
                <span className="text-sm font-semibold text-neutral-700">Total Amount</span>
                <span className="font-serif text-2xl font-bold text-[#6B1220]">
                  {SITE_CONFIG.currencySymbol}
                  {Math.round(selectedOrder.totalAmount || 0).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="rounded-xl border border-neutral-200 bg-white p-4 text-xs text-neutral-700 space-y-1.5">
              <p>
                <strong className="text-[#4A0D16]">Delivery / Pickup Address:</strong>{' '}
                {selectedOrder.deliveryAddress}
              </p>
              {selectedOrder.preferredDate && (
                <p>
                  <strong className="text-[#4A0D16]">Preferred Slot:</strong>{' '}
                  {selectedOrder.preferredDate} {selectedOrder.preferredTime}
                </p>
              )}
              {selectedOrder.instructions && (
                <p>
                  <strong className="text-[#4A0D16]">Instructions:</strong>{' '}
                  {selectedOrder.instructions}
                </p>
              )}
            </div>

            <div className="flex flex-wrap justify-end gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const target = selectedOrder
                  setSelectedOrder(null)
                  setInvoiceOrder(target)
                }}
                className="rounded-xl border border-neutral-300 bg-white px-4 py-2 text-xs font-semibold text-neutral-800 hover:border-[#6B1220]"
              >
                Download / Print Invoice
              </button>
              <button
                type="button"
                onClick={() => handleReorder(selectedOrder)}
                className="rounded-xl bg-[#6B1220] px-4 py-2 text-xs font-semibold text-white hover:bg-[#520D18]"
              >
                Reorder Items
              </button>
            </div>
          </div>
        )}
      </DashboardModal>

      {/* Invoice Modal */}
      <OrderInvoiceModal
        open={Boolean(invoiceOrder)}
        order={invoiceOrder}
        customer={customer}
        onClose={() => setInvoiceOrder(null)}
      />

      {/* Cancel Order Confirmation */}
      <ConfirmDialog
        open={Boolean(cancelTarget)}
        title={`Cancel Order ${cancelTarget?.orderId || ''}?`}
        description="This order can still be cancelled because cutting or delivery dispatch has not started yet. Are you sure you want to cancel?"
        confirmLabel="Yes, Cancel Order"
        cancelLabel="Keep Order"
        showReasonField
        reasonPlaceholder="e.g. Changed pickup time, ordered by mistake..."
        loading={cancelling}
        onConfirm={handleConfirmCancel}
        onClose={() => setCancelTarget(null)}
      />
    </div>
  )
}
