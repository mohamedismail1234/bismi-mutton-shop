import { useLocation, useSearchParams } from 'react-router-dom'
import { ShieldCheck, PhoneCall, MessageCircle } from 'lucide-react'
import BookingForm from '../components/BookingForm'
import { SITE_CONFIG } from '../data/siteConfig'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function Booking() {
  const [searchParams] = useSearchParams()
  const location = useLocation()
  const initialCut = searchParams.get('cut')
  const reorderItems = Array.isArray(location.state?.reorderItems)
    ? location.state.reorderItems
    : null
  const formKey = reorderItems
    ? `reorder-${reorderItems.map((i) => `${i.productId}-${i.quantity}-${i.unit}`).join('|')}`
    : initialCut || 'default'

  useDocumentTitle(
    'Book Fresh Mutton Online',
    'Pre-book fresh goat meat cuts, ribs, leg, liver, brain, heart, kidney, and head at BISMI MUTTON SHOP, Peravurani.'
  )

  return (
    <div>
      {/* Header */}
      <section className="bg-forest-950 py-14 text-cream-50 sm:py-18">
        <div className="container-bismi">
          <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
                Advance Pre-Booking
              </p>
              <h1 className="mt-3 font-serif text-4xl font-semibold text-white sm:text-5xl lg:text-6xl">
                Book Fresh Mutton Online
              </h1>
              <p className="mt-4 text-base leading-relaxed text-cream-100/82">
                Select one or more fresh goat cuts, pick your preferred pickup date and time slot,
                and share your booking reference directly on WhatsApp.
              </p>
            </div>

            <div className="flex flex-wrap gap-4 text-xs text-cream-100/85">
              <span className="inline-flex items-center gap-2 rounded-full border border-cream-100/20 bg-forest-900 px-3.5 py-2">
                <ShieldCheck className="h-4 w-4 text-gold-400" />
                No Online Payment
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-cream-100/20 bg-forest-900 px-3.5 py-2">
                <MessageCircle className="h-4 w-4 text-gold-400" />
                Instant WhatsApp Share
              </span>
              <a
                href={SITE_CONFIG.phoneTel}
                className="inline-flex items-center gap-2 rounded-full border border-gold-400/40 bg-forest-900 px-3.5 py-2 font-semibold text-gold-400 hover:bg-gold-500 hover:text-forest-950 transition-colors"
              >
                <PhoneCall className="h-4 w-4" />
                {SITE_CONFIG.phoneRaw}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Main Booking Section */}
      <section className="py-12 sm:py-16 bg-cream-100">
        <div className="container-bismi">
          <BookingForm key={formKey} initialCut={initialCut} reorderItems={reorderItems} />
        </div>
      </section>
    </div>
  )
}
