import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import {
  CheckCircle2,
  ChevronDown,
  Clock,
  CreditCard,
  Loader2,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RotateCcw,
  Send,
  Truck,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { SITE_CONFIG, buildWhatsAppUrl } from '../../data/siteConfig'
import { useCustomerAuth } from '../../hooks/useCustomerAuth'
import {
  SUPPORT_CATEGORIES,
  fetchCustomerSupportTickets,
  submitCustomerSupportTicket,
} from '../../services/customerService'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const FAQS = [
  {
    q: 'How can I track my fresh mutton order status?',
    a: 'Open My Orders in your dashboard to see live stage updates from Order Placed and Preparing Your Order through Ready for Delivery, Out for Delivery, and Delivered.',
  },
  {
    q: 'When can I cancel an order online?',
    a: 'You can cancel online anytime while your order is in Order Placed, Order Confirmed, or Preparing Your Order status. Once ready or out for delivery, please call the shop directly.',
  },
  {
    q: 'What payment methods do you accept?',
    a: 'Currently we accept Cash on Pickup / Delivery and UPI at the shop counter or upon delivery. No online card payment is required while booking.',
  },
  {
    q: 'Are online prices final?',
    a: 'Online rates are editable sample estimates. Final weight and exact daily market price are confirmed by our shop before packing your order.',
  },
]

const POLICY_CARDS = [
  {
    icon: Package,
    title: 'Order Support',
    text: 'Need to adjust cut sizes, bone-in vs boneless mix, or add organ cuts? Call or WhatsApp us with your Order ID.',
  },
  {
    icon: CreditCard,
    title: 'Payment Support',
    text: 'Pay conveniently on pickup or delivery via cash or UPI. Ask our team for a printed invoice anytime.',
  },
  {
    icon: Truck,
    title: 'Delivery & Pickup',
    text: 'Fresh morning cuts start from 6:00 AM daily at Sethu Road, Anna Nagar, Peravurani. Peak Sunday slots fill early.',
  },
  {
    icon: RotateCcw,
    title: 'Return & Cancellation',
    text: 'Since mutton is perishable, please check your cuts at handoff. Report any quality concern immediately for priority resolution.',
  },
]

export default function CustomerSupportPage() {
  useDocumentTitle('Help & Support', 'Contact BISMI MUTTON SHOP support, read FAQs, or submit a ticket.')
  const { notify } = useOutletContext() || {}
  const { customer } = useCustomerAuth()

  const [openFaq, setOpenFaq] = useState(0)
  const [tickets, setTickets] = useState([])
  const [submitting, setSubmitting] = useState(false)
  const [submittedTicket, setSubmittedTicket] = useState(null)
  const [errors, setErrors] = useState({})
  const [form, setForm] = useState(() => ({
    customerName: customer?.fullName || '',
    mobile: customer?.mobile || '',
    orderId: '',
    issueCategory: SUPPORT_CATEGORIES[0],
    message: '',
  }))

  useEffect(() => {
    let active = true
    fetchCustomerSupportTickets()
      .then((rows) => {
        if (active) setTickets(rows)
      })
      .catch(() => {
        // Non-fatal
      })
    return () => {
      active = false
    }
  }, [])

  const whatsappSupportUrl = buildWhatsAppUrl(
    `Hello ${SITE_CONFIG.businessName}, I need support with my account${
      customer?.fullName ? ` (${customer.fullName})` : ''
    }.`
  )

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    const next = {}
    const cleanMobile = form.mobile.replace(/\D/g, '').slice(-10)
    if (form.customerName.trim().length < 2) {
      next.customerName = 'Customer name is required.'
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      next.mobile = 'Enter a valid 10-digit mobile number.'
    }
    if (form.message.trim().length < 10) {
      next.message = 'Please describe your issue in at least 10 characters.'
    }
    setErrors(next)
    if (Object.keys(next).length > 0) return

    setSubmitting(true)
    try {
      const ticket = await submitCustomerSupportTicket({
        customerName: form.customerName.trim(),
        mobile: cleanMobile,
        orderId: form.orderId.trim(),
        issueCategory: form.issueCategory,
        message: form.message.trim(),
      })
      setSubmittedTicket(ticket)
      setTickets((prev) => [ticket, ...prev])
      setForm((prev) => ({ ...prev, orderId: '', message: '' }))
      notify?.(`Support ticket ${ticket.ticketId} submitted.`)
    } catch (err) {
      notify?.(err.message || 'Could not submit your request.', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-3xl font-semibold text-[#4A0D16]">Help &amp; Support</h1>
        <p className="mt-0.5 text-sm text-neutral-500">
          Questions about an order, payment, or delivery? Our Peravurani shop team is happy to help.
        </p>
      </div>

      {/* Contact Highlight Card */}
      <div className="overflow-hidden rounded-2xl bg-gradient-to-r from-[#4A0D16] via-[#6B1220] to-[#3B0A11] p-6 text-white shadow-md sm:p-8">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-[#D8B970]">
              Direct Shop Assistance
            </p>
            <h2 className="font-serif text-3xl font-semibold text-white">
              {SITE_CONFIG.businessName}
            </h2>
            <p className="flex items-start gap-2 text-xs text-white/80">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-[#D8B970]" />
              {SITE_CONFIG.address}
            </p>
            <p className="flex items-center gap-2 text-xs text-white/80">
              <Clock className="h-4 w-4 shrink-0 text-[#D8B970]" />
              Mon–Fri 6:00 AM–8:30 PM &bull; Sun 5:30 AM–2:30 PM
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={SITE_CONFIG.phoneTel}
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 bg-white/10 px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/20"
            >
              <Phone className="h-4 w-4 text-[#D8B970]" />
              Call {SITE_CONFIG.phoneRaw}
            </a>
            <a
              href={whatsappSupportUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-xl bg-[#C5A255] px-5 py-3 text-sm font-bold text-[#2D080E] shadow-md transition-colors hover:bg-[#D8B970]"
            >
              <MessageCircle className="h-4 w-4" />
              WhatsApp Support
            </a>
          </div>
        </div>
      </div>

      {/* Policy Grid */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {POLICY_CARDS.map((card) => {
          const Icon = card.icon
          return (
            <div
              key={card.title}
              className="rounded-2xl border border-neutral-200 bg-white p-5 shadow-sm"
            >
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#6B1220]/10 text-[#6B1220]">
                <Icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3 font-serif text-xl font-semibold text-[#4A0D16]">{card.title}</h3>
              <p className="mt-1.5 text-xs leading-relaxed text-neutral-600">{card.text}</p>
            </div>
          )
        })}
      </div>

      {/* Support Form + FAQ */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Form */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm lg:col-span-7">
          <h2 className="font-serif text-2xl font-semibold text-[#4A0D16]">
            Submit a Support Request
          </h2>
          <p className="mt-1 text-xs text-neutral-500">
            Your request is saved securely to our backend and tagged with your account.
          </p>

          {submittedTicket && (
            <div className="mt-4 flex items-start gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-xs text-emerald-800">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="font-bold">Support request received — {submittedTicket.ticketId}</p>
                <p className="mt-0.5">
                  Thank you! Our team will contact you on {submittedTicket.mobile} shortly.
                </p>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sup-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
                  Customer Name <span className="text-red-600">*</span>
                </label>
                <input
                  id="sup-name"
                  type="text"
                  value={form.customerName}
                  onChange={(e) => handleChange('customerName', e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#6B1220] focus:bg-white focus:outline-none ${
                    errors.customerName ? 'border-red-500 bg-red-50/40' : 'border-neutral-300 bg-[#FAFAFB]'
                  }`}
                />
                {errors.customerName && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.customerName}</p>
                )}
              </div>

              <div>
                <label htmlFor="sup-mobile" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
                  Mobile Number <span className="text-red-600">*</span>
                </label>
                <input
                  id="sup-mobile"
                  type="tel"
                  inputMode="numeric"
                  value={form.mobile}
                  onChange={(e) => handleChange('mobile', e.target.value)}
                  className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#6B1220] focus:bg-white focus:outline-none ${
                    errors.mobile ? 'border-red-500 bg-red-50/40' : 'border-neutral-300 bg-[#FAFAFB]'
                  }`}
                />
                {errors.mobile && (
                  <p className="mt-1 text-xs font-medium text-red-600">{errors.mobile}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="sup-order" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
                  Order ID <span className="font-normal normal-case text-neutral-400">(optional)</span>
                </label>
                <input
                  id="sup-order"
                  type="text"
                  value={form.orderId}
                  onChange={(e) => handleChange('orderId', e.target.value)}
                  placeholder="e.g. BMS-261229-4821"
                  className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] px-3.5 py-2.5 text-sm focus:border-[#6B1220] focus:bg-white focus:outline-none"
                />
              </div>

              <div>
                <label htmlFor="sup-category" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
                  Issue Category <span className="text-red-600">*</span>
                </label>
                <select
                  id="sup-category"
                  value={form.issueCategory}
                  onChange={(e) => handleChange('issueCategory', e.target.value)}
                  className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] px-3.5 py-2.5 text-sm focus:border-[#6B1220] focus:bg-white focus:outline-none"
                >
                  {SUPPORT_CATEGORIES.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="sup-message" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600">
                Message <span className="text-red-600">*</span>
              </label>
              <textarea
                id="sup-message"
                rows={4}
                value={form.message}
                onChange={(e) => handleChange('message', e.target.value)}
                placeholder="Tell us how we can help..."
                className={`w-full rounded-xl border px-3.5 py-2.5 text-sm focus:border-[#6B1220] focus:bg-white focus:outline-none ${
                  errors.message ? 'border-red-500 bg-red-50/40' : 'border-neutral-300 bg-[#FAFAFB]'
                }`}
              />
              {errors.message && (
                <p className="mt-1 text-xs font-medium text-red-600">{errors.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B1220] px-6 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#520D18] disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#D8B970]" />
                  Submitting...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4 text-[#D8B970]" />
                  Submit Support Request
                </>
              )}
            </button>
          </form>
        </section>

        {/* FAQ Accordion */}
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm lg:col-span-5">
          <h2 className="font-serif text-2xl font-semibold text-[#4A0D16]">
            Frequently Asked Questions
          </h2>
          <div className="mt-4 divide-y divide-neutral-100">
            {FAQS.map((item, idx) => {
              const isOpen = openFaq === idx
              return (
                <div key={item.q} className="py-3">
                  <button
                    type="button"
                    onClick={() => setOpenFaq(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-[#4A0D16]"
                  >
                    <span>{item.q}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-[#C5A255] transition-transform ${
                        isOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.p
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden pt-2 text-xs leading-relaxed text-neutral-600"
                      >
                        {item.a}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        </section>
      </div>

      {/* Recent Support Tickets */}
      {tickets.length > 0 && (
        <section className="rounded-2xl border border-neutral-200 bg-white p-6 shadow-sm">
          <h2 className="font-serif text-2xl font-semibold text-[#4A0D16]">
            Your Recent Support Requests
          </h2>
          <div className="mt-4 divide-y divide-neutral-100">
            {tickets.slice(0, 5).map((t) => (
              <div key={t.ticketId} className="flex flex-col justify-between gap-2 py-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-semibold text-neutral-900">
                    <span className="font-mono text-[#6B1220]">{t.ticketId}</span> &bull;{' '}
                    {t.issueCategory}
                  </p>
                  <p className="text-xs text-neutral-600 line-clamp-1">{t.message}</p>
                </div>
                <span className="inline-flex w-fit rounded-full border border-[#C5A255]/40 bg-[#F8F2DF] px-3 py-1 text-[11px] font-semibold text-[#5C4412]">
                  {t.status}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}
