import { MapPin, Phone, Clock, MessageCircle, ExternalLink } from 'lucide-react'
import ContactForm from '../components/ContactForm'
import { SITE_CONFIG, buildWhatsAppUrl } from '../data/siteConfig'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function Contact() {
  useDocumentTitle(
    'Contact Us',
    'Contact BISMI MUTTON SHOP at Sethu Road, Anna Nagar, Peravurani, Tamil Nadu. Call or WhatsApp 8012222008.'
  )

  const whatsappUrl = buildWhatsAppUrl(
    `Hello ${SITE_CONFIG.businessName}, I have a question regarding fresh mutton cuts.`
  )

  return (
    <div>
      {/* Header */}
      <section className="bg-forest-950 py-16 text-cream-50 sm:py-20">
        <div className="container-bismi">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
            We&apos;re Here to Help
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-white sm:text-5xl lg:text-6xl">
            Contact {SITE_CONFIG.businessName}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-cream-100/82">
            Have a question about today&apos;s cuts, bulk festival orders, or pickup timings? Call
            us, message on WhatsApp, or send a note using the form below.
          </p>
        </div>
      </section>

      <section className="py-16 sm:py-20 bg-cream-100">
        <div className="container-bismi grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: Shop Contact Details & Hours */}
          <div className="space-y-6 lg:col-span-5">
            <div className="surface-card p-6 sm:p-7 space-y-6">
              <div>
                <p className="eyebrow">Reach Us Directly</p>
                <h2 className="mt-1 font-serif text-3xl font-semibold text-forest-900">
                  Shop Information
                </h2>
              </div>

              <div className="space-y-5 text-sm">
                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-forest-900">{SITE_CONFIG.businessName}</p>
                    <p className="mt-0.5 leading-relaxed text-ink-700">{SITE_CONFIG.address}</p>
                  </div>
                </div>

                <div className="flex items-start gap-3.5">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
                    <Phone className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-semibold text-forest-900">Mobile Number</p>
                    <a
                      href={SITE_CONFIG.phoneTel}
                      className="mt-0.5 inline-block text-base font-bold text-forest-800 hover:text-gold-600"
                    >
                      {SITE_CONFIG.phoneDisplay}
                    </a>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
                <a href={SITE_CONFIG.phoneTel} className="btn-primary w-full">
                  <Phone className="h-4 w-4 text-gold-400" />
                  Call Now
                </a>
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-gold w-full"
                >
                  <MessageCircle className="h-4 w-4" />
                  WhatsApp
                </a>
              </div>
            </div>

            {/* Opening Hours (Editable in siteConfig.js) */}
            <div className="surface-card p-6 sm:p-7">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-gold-600" />
                <h2 className="font-serif text-2xl font-semibold text-forest-900">
                  Opening Hours
                </h2>
              </div>
              <p className="mt-1 text-xs text-ink-500">
                Timings may vary on public holidays and festival mornings — call ahead to confirm.
              </p>
              <ul className="mt-4 divide-y divide-cream-200 text-sm">
                {SITE_CONFIG.openingHours.map((row) => (
                  <li key={row.day} className="py-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-forest-900">{row.day}</span>
                      <span className="font-medium text-ink-900">{row.hours}</span>
                    </div>
                    <p className="mt-0.5 text-xs text-ink-500">{row.note}</p>
                  </li>
                ))}
              </ul>
            </div>

            {/* Google Maps Location Card */}
            <div className="surface-card overflow-hidden">
              <div className="bg-forest-900 px-6 py-5 text-cream-50">
                <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-400">
                  Location Map
                </p>
                <h3 className="mt-1 font-serif text-2xl font-semibold text-white">
                  Sethu Road, Anna Nagar
                </h3>
                <p className="mt-1 text-xs text-cream-100/75">Peravurani, Tamil Nadu</p>
              </div>
              <div className="p-6">
                <p className="text-sm leading-relaxed text-ink-700">
                  Open Google Maps for turn-by-turn directions right to our shop counter on Sethu
                  Road.
                </p>
                <a
                  href={SITE_CONFIG.googleMapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-outline mt-4 w-full"
                >
                  Open in Google Maps
                  <ExternalLink className="h-4 w-4" />
                </a>
              </div>
            </div>
          </div>

          {/* Right: Contact Form */}
          <div className="lg:col-span-7">
            <div className="surface-card p-6 sm:p-8 lg:p-10">
              <p className="eyebrow">Online Inquiry</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl">
                Send Us a Message
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-700">
                Send your inquiry using the form below. For urgent same-day orders or festival
                bulk requests, please call or message us directly on WhatsApp.
              </p>

              <div className="mt-7">
                <ContactForm />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
