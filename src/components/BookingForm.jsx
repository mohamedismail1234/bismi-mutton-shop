import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import {
  Plus,
  Trash2,
  CheckCircle2,
  MessageCircle,
  Calendar,
  Clock,
  ShoppingBag,
  Info,
  Loader2,
  RotateCcw,
  Mail,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { getUnitPrice } from '../data/products'
import { useStore } from '../hooks/useStore'
import { useCustomerAuth } from '../hooks/useCustomerAuth'
import { SITE_CONFIG } from '../data/siteConfig'
import {
  submitBookingRequest,
  buildBookingWhatsAppUrl,
  getSavedBookings,
} from '../services/bookingService'
import { sendBookingReceivedEmail } from '../services/emailService'
import { createCustomerOrder } from '../services/customerService'

const PICKUP_SLOTS = [
  '6:00 AM – 7:30 AM',
  '7:30 AM – 9:00 AM',
  '9:00 AM – 11:00 AM',
  '11:00 AM – 1:00 PM',
  '4:00 PM – 6:00 PM',
  '6:00 PM – 8:00 PM',
]

function getTodayIso() {
  const d = new Date()
  const year = d.getFullYear()
  const month = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function createOrderLine(productList, productId) {
  const found = productList.find((p) => p.id === productId)
  const product = found || productList[0]
  return {
    lineId: `${product.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    productId: product.id,
    unit: product.unit,
    quantity: product.minQty >= 1 ? 1 : 1,
  }
}

function formatTotalQuantity(items) {
  const kg = items.filter((i) => i.unit === 'Kg').reduce((s, i) => s + Number(i.quantity || 0), 0)
  const pcs = items
    .filter((i) => i.unit === 'Pieces')
    .reduce((s, i) => s + Number(i.quantity || 0), 0)
  const parts = []
  if (kg > 0) parts.push(`${Number(kg.toFixed(2))} Kg`)
  if (pcs > 0) parts.push(`${pcs} ${pcs === 1 ? 'Piece' : 'Pieces'}`)
  return parts.length > 0 ? parts.join(' + ') : '0'
}

export default function BookingForm({ initialCut = null, reorderItems = null }) {
  const { products, refreshOrders } = useStore()
  const { isAuthenticated, customer } = useCustomerAuth()
  const availableProducts = useMemo(() => {
    const active = products.filter((p) => p.available !== false)
    return active.length > 0 ? active : products
  }, [products])

  const [orderLines, setOrderLines] = useState(() => {
    if (Array.isArray(reorderItems) && reorderItems.length > 0) {
      const mapped = reorderItems
        .map((item) => {
          const found = availableProducts.find((p) => p.id === item.productId)
          if (!found) return null
          const allowedUnits = found.allowedUnits?.length ? found.allowedUnits : [found.unit]
          const unit = allowedUnits.includes(item.unit) ? item.unit : found.unit
          return {
            lineId: `${found.id}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
            productId: found.id,
            unit,
            quantity: Math.max(unit === 'Kg' ? 0.5 : 1, Number(item.quantity) || 1),
          }
        })
        .filter(Boolean)
      if (mapped.length > 0) return mapped
    }
    const valid = initialCut && availableProducts.some((p) => p.id === initialCut)
    return [createOrderLine(availableProducts, valid ? initialCut : availableProducts[0]?.id)]
  })
  const [itemError, setItemError] = useState('')
  const [confirmation, setConfirmation] = useState(null)
  const [recentBookings, setRecentBookings] = useState(() => getSavedBookings().slice(0, 3))

  const today = getTodayIso()

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({
    defaultValues: {
      customerName: customer?.fullName || '',
      mobile: customer?.mobile || '',
      whatsappNumber: '',
      email: customer?.email || '',
      preferredDate: today,
      preferredTime: PICKUP_SLOTS[1],
      instructions: '',
    },
  })

  const enrichedItems = useMemo(() => {
    return orderLines.map((line) => {
      const product =
        availableProducts.find((p) => p.id === line.productId) ||
        products.find((p) => p.id === line.productId) ||
        availableProducts[0]
      const unitPrice = getUnitPrice(product, line.unit)
      const qty = Math.max(0, Number(line.quantity) || 0)
      return {
        ...line,
        name: product.name,
        tamilName: product.tamilName,
        image: product.image,
        allowedUnits: product.allowedUnits?.length ? product.allowedUnits : [product.unit],
        step: line.unit === 'Kg' ? 0.5 : 1,
        minQty: line.unit === 'Kg' ? 0.5 : 1,
        unitPrice,
        lineTotal: unitPrice * qty,
      }
    })
  }, [orderLines, availableProducts, products])

  const estimatedTotal = useMemo(
    () => enrichedItems.reduce((sum, item) => sum + item.lineTotal, 0),
    [enrichedItems]
  )

  const totalSummaryText = useMemo(() => formatTotalQuantity(enrichedItems), [enrichedItems])

  const handleProductChange = (lineId, newProductId) => {
    const product = availableProducts.find((p) => p.id === newProductId)
    if (!product) return
    setItemError('')
    setOrderLines((prev) =>
      prev.map((line) =>
        line.lineId === lineId
          ? {
              ...line,
              productId: product.id,
              unit: product.unit,
              quantity: product.unit === 'Kg' ? 1 : 1,
            }
          : line
      )
    )
  }

  const handleUnitChange = (lineId, newUnit) => {
    setItemError('')
    setOrderLines((prev) =>
      prev.map((line) =>
        line.lineId === lineId
          ? {
              ...line,
              unit: newUnit,
              quantity: newUnit === 'Pieces' ? Math.max(1, Math.round(line.quantity)) : line.quantity || 1,
            }
          : line
      )
    )
  }

  const handleQtyChange = (lineId, newQty) => {
    setItemError('')
    setOrderLines((prev) =>
      prev.map((line) => (line.lineId === lineId ? { ...line, quantity: newQty } : line))
    )
  }

  const handleAddLine = () => {
    const unused = availableProducts.find((p) => !orderLines.some((l) => l.productId === p.id))
    setOrderLines((prev) => [
      ...prev,
      createOrderLine(availableProducts, unused ? unused.id : availableProducts[0]?.id),
    ])
  }

  const handleRemoveLine = (lineId) => {
    if (orderLines.length === 1) return
    setOrderLines((prev) => prev.filter((l) => l.lineId !== lineId))
  }

  const onSubmit = async (formValues) => {
    const invalidItem = enrichedItems.find((item) => !item.quantity || Number(item.quantity) <= 0)
    if (enrichedItems.length === 0 || invalidItem) {
      setItemError('Please select at least one meat cut with a quantity greater than 0.')
      return
    }

    setItemError('')
    let saved
    try {
      saved = await submitBookingRequest({
        customerName: formValues.customerName.trim(),
        mobile: formValues.mobile.trim(),
        whatsappNumber: formValues.whatsappNumber.trim(),
        email: formValues.email.trim(),
        preferredDate: formValues.preferredDate,
        preferredTime: formValues.preferredTime,
        instructions: formValues.instructions.trim(),
        items: enrichedItems.map((i) => ({
          productId: i.productId,
          name: i.name,
          quantity: Number(i.quantity),
          unit: i.unit,
          unitPrice: i.unitPrice,
          lineTotal: i.lineTotal,
        })),
        totalSummaryText,
        estimatedTotal,
      })
    } catch (err) {
      setItemError(err.message || 'Could not save your booking right now. Please try again.')
      return
    }

    const emailResult = saved.email
      ? await sendBookingReceivedEmail(saved)
      : { sent: false, mode: 'skipped' }

    let syncedToAccount = Boolean(saved.customerId)
    if (isAuthenticated && !syncedToAccount) {
      try {
        await createCustomerOrder({
          reference: saved.reference,
          email: saved.email,
          items: enrichedItems.map((i) => ({
            productId: i.productId,
            name: i.name,
            image: typeof i.image === 'string' && !i.image.startsWith('data:') ? i.image : '',
            quantity: Number(i.quantity),
            unit: i.unit,
            unitPrice: i.unitPrice,
            lineTotal: i.lineTotal,
          })),
          totalSummaryText,
          preferredDate: saved.preferredDate,
          preferredTime: saved.preferredTime,
          instructions: saved.instructions,
        })
        syncedToAccount = true
      } catch {
        // Non-fatal: booking confirmation still succeeds
      }
    }

    refreshOrders()
    setConfirmation({ ...saved, bookingEmailSent: emailResult.sent, syncedToAccount })
    setRecentBookings(getSavedBookings().slice(0, 3))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleNewBooking = () => {
    setConfirmation(null)
    setOrderLines([createOrderLine(availableProducts, availableProducts[0]?.id)])
    reset({
      customerName: '',
      mobile: '',
      whatsappNumber: '',
      email: '',
      preferredDate: today,
      preferredTime: PICKUP_SLOTS[1],
      instructions: '',
    })
  }

  // Confirmation View
  if (confirmation) {
    const waUrl = buildBookingWhatsAppUrl(confirmation)
    return (
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-3xl"
      >
        <div className="surface-card overflow-hidden">
          <div className="bg-forest-900 px-6 py-8 text-center text-cream-50 sm:px-10">
            <span className="mx-auto inline-flex h-14 w-14 items-center justify-center rounded-full bg-gold-500 text-forest-950 shadow-lg">
              <CheckCircle2 className="h-8 w-8" />
            </span>
            <h2 className="mt-4 font-serif text-3xl font-semibold text-white sm:text-4xl">
              Booking Request Received!
            </h2>
            <p className="mt-2 text-sm text-cream-100/85">
              {confirmation.bookingEmailSent
                ? `We emailed your booking summary to ${confirmation.email}. You will receive another email once our shop confirms your order.`
                : confirmation.email
                  ? `Your booking is saved. We will send your confirmation update to ${confirmation.email} once approved by our shop.`
                  : 'Please share your order details on WhatsApp so our shop can confirm availability and today’s final price.'}
            </p>
            <div className="mt-5 inline-flex flex-col items-center rounded-xl border border-gold-400/40 bg-forest-950/60 px-6 py-3">
              <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold-400">
                Booking Reference
              </span>
              <span className="mt-0.5 font-mono text-xl font-bold tracking-wider text-white">
                {confirmation.reference}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8 space-y-6">
            {/* Customer & Pickup */}
            <div className="grid grid-cols-1 gap-4 rounded-2xl bg-cream-50 border border-cream-200 p-5 sm:grid-cols-2">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-500">Customer</p>
                <p className="mt-1 font-semibold text-forest-900">{confirmation.customerName}</p>
                <p className="text-sm text-ink-700">Mobile: {confirmation.mobile}</p>
                {confirmation.whatsappNumber && (
                  <p className="text-sm text-ink-700">WhatsApp: {confirmation.whatsappNumber}</p>
                )}
                {confirmation.email && (
                  <p className="text-sm text-ink-700">Email: {confirmation.email}</p>
                )}
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-ink-500">Pickup Slot</p>
                <p className="mt-1 font-semibold text-forest-900">{confirmation.preferredDate}</p>
                <p className="text-sm text-ink-700">{confirmation.preferredTime}</p>
                <p className="mt-1 text-xs font-medium text-gold-600">{confirmation.status}</p>
              </div>
            </div>

            {/* Order Items */}
            <div>
              <h3 className="font-serif text-2xl font-semibold text-forest-900">Order Summary</h3>
              <div className="mt-3 divide-y divide-cream-200 rounded-2xl border border-cream-200 bg-white">
                {confirmation.items.map((item, idx) => (
                  <div key={`${item.productId}-${idx}`} className="flex items-center justify-between gap-4 p-4">
                    <div>
                      <p className="font-semibold text-forest-900">{item.name}</p>
                      <p className="text-xs text-ink-500">
                        {item.quantity} {item.unit} &times; {SITE_CONFIG.currencySymbol}
                        {item.unitPrice.toLocaleString('en-IN')} (sample rate)
                      </p>
                    </div>
                    <p className="font-bold text-forest-900">
                      {SITE_CONFIG.currencySymbol}
                      {Math.round(item.lineTotal).toLocaleString('en-IN')}
                    </p>
                  </div>
                ))}
                <div className="flex items-center justify-between bg-cream-50 p-4 rounded-b-2xl">
                  <div>
                    <p className="text-sm font-semibold text-forest-900">Estimated Total</p>
                    <p className="text-xs text-ink-500">Total Qty: {confirmation.totalSummaryText}</p>
                  </div>
                  <p className="font-serif text-2xl font-bold text-forest-900">
                    {SITE_CONFIG.currencySymbol}
                    {Math.round(confirmation.estimatedTotal).toLocaleString('en-IN')}
                  </p>
                </div>
              </div>
            </div>

            {confirmation.instructions && (
              <div className="rounded-xl border border-cream-200 bg-cream-50 p-4 text-sm text-ink-700">
                <strong className="text-forest-900">Special Instructions: </strong>
                {confirmation.instructions}
              </div>
            )}

            {/* Disclaimer */}
            <div className="flex items-start gap-2.5 rounded-xl border border-gold-500/35 bg-gold-100/60 p-4 text-xs leading-relaxed text-ink-700">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-gold-600" />
              <p>
                This is a <strong>booking request saved to our system</strong>. Final cut
                availability and exact daily market price must be confirmed by{' '}
                {SITE_CONFIG.businessName}. No online payment is collected.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold flex-1 !py-3.5 text-center"
              >
                <MessageCircle className="h-5 w-5" />
                Send Booking on WhatsApp ({SITE_CONFIG.phoneRaw})
              </a>
              {confirmation.syncedToAccount && (
                <Link to="/customer/orders" className="btn-primary !py-3.5">
                  <ShoppingBag className="h-4 w-4 text-gold-400" />
                  Track in My Orders
                </Link>
              )}
              <button type="button" onClick={handleNewBooking} className="btn-outline !py-3.5">
                <RotateCcw className="h-4 w-4" />
                New Booking
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    )
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
      {/* Left: Form Inputs */}
      <div className="space-y-6 lg:col-span-8">
        {/* Step 1: Meat Selection */}
        <section className="surface-card p-5 sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-cream-200 pb-4">
            <div>
              <p className="eyebrow">Step 1</p>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-forest-900 sm:text-3xl">
                Select Your Fresh Cuts
              </h2>
            </div>
            <button
              type="button"
              onClick={handleAddLine}
              className="btn-outline !px-4 !py-2 !text-xs"
            >
              <Plus className="h-4 w-4" />
              Add Another Cut
            </button>
          </div>

          <p className="mt-3 text-xs text-ink-500">
            Prices shown are editable <strong>sample estimates</strong>. Final weight and market
            price are confirmed at pickup.
          </p>

          {itemError && (
            <p role="alert" className="mt-3 rounded-xl bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700">
              {itemError}
            </p>
          )}

          <div className="mt-5 space-y-4">
            <AnimatePresence initial={false}>
              {enrichedItems.map((item, idx) => (
                <motion.div
                  key={item.lineId}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, height: 0 }}
                  transition={{ duration: 0.2 }}
                  className="grid grid-cols-1 gap-4 rounded-2xl border border-cream-300 bg-cream-50/70 p-4 sm:grid-cols-[96px_1fr]"
                >
                  {/* Selected product thumbnail */}
                  <div className="overflow-hidden rounded-xl border border-cream-300 bg-white aspect-[4/3] sm:h-24 sm:w-24 sm:aspect-auto">
                    <img
                      src={item.image}
                      alt={item.name}
                      className="h-full w-full object-cover"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-12 sm:items-end">
                    <div className="sm:col-span-5">
                      <label htmlFor={`cut-${item.lineId}`} className="field-label">
                        Meat Type #{idx + 1}
                      </label>
                      <select
                        id={`cut-${item.lineId}`}
                        value={item.productId}
                        onChange={(e) => handleProductChange(item.lineId, e.target.value)}
                        className="field-input !bg-white"
                      >
                        {availableProducts.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({SITE_CONFIG.currencySymbol}
                            {Number(p.pricePerUnit).toLocaleString('en-IN')}/{p.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <label htmlFor={`unit-${item.lineId}`} className="field-label">
                        Unit
                      </label>
                      <select
                        id={`unit-${item.lineId}`}
                        value={item.unit}
                        onChange={(e) => handleUnitChange(item.lineId, e.target.value)}
                        className="field-input !bg-white"
                      >
                        {item.allowedUnits.map((u) => (
                          <option key={u} value={u}>
                            {u}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label htmlFor={`qty-${item.lineId}`} className="field-label">
                        Quantity
                      </label>
                      <input
                        id={`qty-${item.lineId}`}
                        type="number"
                        min={item.minQty}
                        step={item.step}
                        value={item.quantity}
                        onChange={(e) => handleQtyChange(item.lineId, e.target.value)}
                        className="field-input !bg-white"
                      />
                    </div>

                    <div className="flex items-center justify-between sm:col-span-2 sm:flex-col sm:items-end sm:gap-2">
                      <span className="text-sm font-bold text-forest-900">
                        {SITE_CONFIG.currencySymbol}
                        {Math.round(item.lineTotal).toLocaleString('en-IN')}
                      </span>
                      {orderLines.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveLine(item.lineId)}
                          aria-label={`Remove ${item.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 bg-white text-red-600 transition-colors hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </section>

        {/* Step 2: Customer & Pickup Details */}
        <section className="surface-card p-5 sm:p-7">
          <div className="border-b border-cream-200 pb-4">
            <p className="eyebrow">Step 2</p>
            <h2 className="mt-1 font-serif text-2xl font-semibold text-forest-900 sm:text-3xl">
              Customer &amp; Pickup Details
            </h2>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="bk-name" className="field-label">
                Customer Name <span className="text-red-600">*</span>
              </label>
              <input
                id="bk-name"
                type="text"
                placeholder="Your full name"
                className={`field-input ${errors.customerName ? '!border-red-500' : ''}`}
                {...register('customerName', {
                  required: 'Customer name is required.',
                  minLength: { value: 2, message: 'Enter at least 2 characters.' },
                })}
              />
              {errors.customerName && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.customerName.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="bk-mobile" className="field-label">
                Mobile Number <span className="text-red-600">*</span>
              </label>
              <input
                id="bk-mobile"
                type="tel"
                inputMode="numeric"
                placeholder="10-digit mobile number"
                className={`field-input ${errors.mobile ? '!border-red-500' : ''}`}
                {...register('mobile', {
                  required: 'Mobile number is required.',
                  pattern: {
                    value: /^[6-9]\d{9}$/,
                    message: 'Enter a valid 10-digit Indian mobile number.',
                  },
                })}
              />
              {errors.mobile && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.mobile.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="bk-whatsapp" className="field-label">
                WhatsApp Number{' '}
                <span className="text-ink-400 font-normal normal-case">(optional)</span>
              </label>
              <input
                id="bk-whatsapp"
                type="tel"
                inputMode="numeric"
                placeholder="If different from mobile"
                className={`field-input ${errors.whatsappNumber ? '!border-red-500' : ''}`}
                {...register('whatsappNumber', {
                  validate: (value) =>
                    !value || /^[6-9]\d{9}$/.test(value.trim()) || 'Enter a valid 10-digit number.',
                })}
              />
              {errors.whatsappNumber && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.whatsappNumber.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="bk-email" className="field-label">
                Email Address{' '}
                <span className="text-ink-400 font-normal normal-case">(optional)</span>
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  id="bk-email"
                  type="email"
                  placeholder="you@example.com"
                  className={`field-input !pl-10 ${errors.email ? '!border-red-500' : ''}`}
                  {...register('email', {
                    validate: (value) =>
                      !value ||
                      /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ||
                      'Enter a valid email address.',
                  })}
                />
              </div>
              <p className="mt-1.5 text-xs font-medium text-forest-800">
                Email is best for notifications — add it to receive instant order confirmation.
              </p>
              {errors.email && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="sm:col-span-2 grid grid-cols-1 gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="bk-date" className="field-label">
                Preferred Booking Date <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Calendar className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  id="bk-date"
                  type="date"
                  min={today}
                  className={`field-input !pl-10 ${errors.preferredDate ? '!border-red-500' : ''}`}
                  {...register('preferredDate', { required: 'Please choose a pickup date.' })}
                />
              </div>
              {errors.preferredDate && (
                <p className="mt-1.5 text-xs font-medium text-red-600">{errors.preferredDate.message}</p>
              )}
            </div>

            <div>
              <label htmlFor="bk-time" className="field-label">
                Preferred Pickup Time <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <Clock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <select
                  id="bk-time"
                  className="field-input !pl-10"
                  {...register('preferredTime', { required: 'Please select a pickup time slot.' })}
                >
                  {PICKUP_SLOTS.map((slot) => (
                    <option key={slot} value={slot}>
                      {slot}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="bk-notes" className="field-label">
                Special Instructions{' '}
                <span className="text-ink-400 font-normal normal-case">(optional)</span>
              </label>
              <textarea
                id="bk-notes"
                rows={3}
                placeholder="e.g. Medium biryani cuts, remove extra fat, pack liver separately..."
                className="field-input resize-y"
                {...register('instructions')}
              />
            </div>
          </div>
        </section>
      </div>

      {/* Right: Sticky Order Summary */}
      <aside className="space-y-5 lg:col-span-4 lg:sticky lg:top-28">
        <div className="surface-card overflow-hidden">
          <div className="bg-forest-900 px-6 py-4 text-cream-50 flex items-center justify-between">
            <h3 className="font-serif text-2xl font-semibold">Order Summary</h3>
            <ShoppingBag className="h-5 w-5 text-gold-400" />
          </div>

          <div className="p-6 space-y-4">
            <ul className="space-y-3 divide-y divide-cream-200">
              {enrichedItems.map((item) => (
                <li key={item.lineId} className="flex items-center gap-3 pt-3 first:pt-0">
                  <img
                    src={item.image}
                    alt={item.name}
                    className="h-12 w-12 shrink-0 rounded-lg object-cover border border-cream-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold text-forest-900">{item.name}</p>
                    <p className="text-xs text-ink-500">
                      {item.quantity || 0} {item.unit} &times; {SITE_CONFIG.currencySymbol}
                      {item.unitPrice.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <p className="text-sm font-bold text-forest-900">
                    {SITE_CONFIG.currencySymbol}
                    {Math.round(item.lineTotal).toLocaleString('en-IN')}
                  </p>
                </li>
              ))}
            </ul>

            <div className="border-t border-cream-300 pt-4 space-y-2 text-sm">
              <div className="flex justify-between text-ink-700">
                <span>Estimated Total Qty</span>
                <span className="font-semibold text-forest-900">{totalSummaryText}</span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="font-semibold text-forest-900">Estimated Amount</span>
                <span className="font-serif text-3xl font-bold text-forest-900">
                  {SITE_CONFIG.currencySymbol}
                  {Math.round(estimatedTotal).toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex items-start gap-2 rounded-xl border border-gold-500/35 bg-gold-100/60 p-3 text-xs leading-relaxed text-ink-700">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-gold-600" />
              <p>
                Booking is a <strong>request only</strong>. Final availability and daily price will
                be confirmed by the shop. Pay at pickup.
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-gold w-full !py-3.5 text-sm sm:text-base"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Confirming Request...
                </>
              ) : (
                'Confirm Booking Request'
              )}
            </button>
          </div>
        </div>

        {/* Recent local bookings reminder */}
        {recentBookings.length > 0 && (
          <div className="rounded-2xl border border-cream-300 bg-white/80 p-5">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-ink-500">
              Recent Requests (Saved in Browser)
            </h4>
            <ul className="mt-3 space-y-2.5 text-xs">
              {recentBookings.map((b) => (
                <li
                  key={b.reference}
                  className="flex items-center justify-between gap-2 rounded-lg bg-cream-50 px-3 py-2 border border-cream-200"
                >
                  <div>
                    <p className="font-mono font-bold text-forest-900">{b.reference}</p>
                    <p className="text-ink-500">
                      {b.preferredDate} &bull; {b.totalSummaryText}
                    </p>
                  </div>
                  <span className="font-semibold text-forest-800">
                    {SITE_CONFIG.currencySymbol}
                    {Math.round(b.estimatedTotal).toLocaleString('en-IN')}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </aside>
    </form>
  )
}
