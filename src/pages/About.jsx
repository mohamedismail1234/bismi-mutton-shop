import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ShieldCheck, Sparkles, Scale, ThermometerSnowflake, CheckCircle2, ArrowRight } from 'lucide-react'
import { SITE_CONFIG } from '../data/siteConfig'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import shopInteriorImg from '../assets/images/shop-interior.jpg'
import butcherPrepImg from '../assets/images/butcher-prep.jpg'
import displayCounterImg from '../assets/images/display-counter.jpg'

const HYGIENE_STANDARDS = [
  {
    icon: Sparkles,
    title: 'Daily Sanitized Surfaces',
    text: 'Stainless steel cutting tables, blades, and trays are washed and sanitized thoroughly between batches and at close of service.',
  },
  {
    icon: ThermometerSnowflake,
    title: 'Chilled Display Storage',
    text: 'Temperature-controlled glass counters protect every cut from dust, flies, and warm outdoor air.',
  },
  {
    icon: ShieldCheck,
    title: 'Clean Handling Gear',
    text: 'Staff wear clean aprons and food-safe gloves during trimming, inspection, and parcel packing.',
  },
  {
    icon: Scale,
    title: 'Transparent Weighing',
    text: 'Every order is cut and weighed openly in front of the customer with zero guesswork.',
  },
]

const WHY_CHOOSE_LIST = [
  'Freshly prepared goat meat stocked every morning starting 6:00 AM',
  'Custom cut sizes — fine curry cubes, biryani pieces, bone-in chops, or whole leg',
  'Clean separation of specialty organs (liver, heart, brain, kidney) in chilled trays',
  'Honest, polite neighborhood service on Sethu Road, Anna Nagar, Peravurani',
  'Convenient advance booking online or over WhatsApp ahead of Sundays and festivals',
  'Clear customer education on nutritional profiles of different goat cuts',
]

export default function About() {
  useDocumentTitle(
    'About Us',
    'Learn about BISMI MUTTON SHOP in Anna Nagar, Peravurani — our story, commitment to freshness, and hygiene standards.'
  )

  return (
    <div>
      {/* Editorial Page Header */}
      <section className="bg-forest-950 py-16 text-cream-50 sm:py-20">
        <div className="container-bismi">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
            Our Story &amp; Values
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-white sm:text-5xl lg:text-6xl">
            About {SITE_CONFIG.businessName}
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-cream-100/82">
            Bringing clean retail standards, tender daily cuts, and honest neighborhood care to
            Peravurani households.
          </p>
        </div>
      </section>

      {/* Our Story & About */}
      <section className="py-16 sm:py-20 bg-cream-50">
        <div className="container-bismi grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="lg:col-span-6 space-y-5"
          >
            <p className="eyebrow">Our Story</p>
            <h2 className="font-serif text-3xl font-semibold text-forest-900 sm:text-4xl">
              Raising the Standard for Everyday Fresh Mutton
            </h2>
            <p className="text-base leading-relaxed text-ink-700">
              In towns like Peravurani, mutton is at the heart of Sunday lunches, welcoming guests,
              and cherished family celebrations. Yet customers have often had to compromise on
              cleanliness, waiting times, or consistent cut quality.
            </p>
            <p className="text-base leading-relaxed text-ink-700">
              <strong className="text-forest-900">{SITE_CONFIG.businessName}</strong> was created
              on Sethu Road, Anna Nagar to offer a welcoming, spotless alternative — where every
              family can see what they are buying, request exact cut styles, and bring home fresh
              goat meat with complete peace of mind.
            </p>
            <div className="rounded-2xl border border-cream-300 bg-cream-100 p-5 text-sm text-ink-700">
              <strong className="block font-serif text-xl text-forest-900">
                Visit Us in Peravurani
              </strong>
              <p className="mt-1">{SITE_CONFIG.address}</p>
              <p className="mt-1">
                Phone:{' '}
                <a href={SITE_CONFIG.phoneTel} className="font-semibold text-forest-900 hover:text-gold-600">
                  {SITE_CONFIG.phoneDisplay}
                </a>
              </p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-6"
          >
            <div className="overflow-hidden rounded-3xl border border-cream-300 shadow-[0_24px_50px_-24px_rgba(21,52,37,0.3)]">
              <img
                src={shopInteriorImg}
                alt="Spotless interior of BISMI MUTTON SHOP"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </motion.div>
        </div>
      </section>

      {/* Our Commitment to Freshness */}
      <section className="py-16 sm:py-20 bg-white border-y border-cream-200">
        <div className="container-bismi grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-2 lg:order-1 lg:col-span-6"
          >
            <div className="overflow-hidden rounded-3xl border border-cream-300 shadow-[0_24px_50px_-24px_rgba(21,52,37,0.3)]">
              <img
                src={butcherPrepImg}
                alt="Butcher carefully preparing fresh goat meat with hygienic gloves"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="order-1 lg:order-2 lg:col-span-6 space-y-5"
          >
            <p className="eyebrow">Freshness First</p>
            <h2 className="font-serif text-3xl font-semibold text-forest-900 sm:text-4xl">
              Our Commitment to Freshness
            </h2>
            <p className="text-base leading-relaxed text-ink-700">
              True freshness starts early in the morning. Before our doors open at 6:00 AM, our
              team inspects, trims, and arranges each cut cleanly into chilled trays so natural
              color, tenderness, and aroma remain intact.
            </p>
            <p className="text-base leading-relaxed text-ink-700">
              We encourage advance booking for specialty cuts like liver, brain, heart, kidney,
              and goat head, as well as peak Sunday and festival orders — helping reduce waste and
              ensuring your order is freshly prepared right when you need it.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Quality & Hygiene Standards */}
      <section className="py-16 sm:py-20 bg-cream-100">
        <div className="container-bismi">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">How We Work</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl lg:text-5xl">
              Quality &amp; Hygiene Standards
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-700 sm:text-base">
              Clean practices at every step — from morning preparation to wrapping your parcel.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {HYGIENE_STANDARDS.map((std, idx) => {
              const Icon = std.icon
              return (
                <motion.div
                  key={std.title}
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: idx * 0.06 }}
                  className="surface-card p-6"
                >
                  <span className="inline-flex h-12 w-12 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 font-serif text-2xl font-semibold text-forest-900">
                    {std.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">{std.text}</p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Why Customers Choose Us */}
      <section className="py-16 sm:py-20 bg-cream-50 border-t border-cream-200">
        <div className="container-bismi grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <div className="lg:col-span-6">
            <p className="eyebrow">Trusted Locally</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl">
              Why Customers Choose Us
            </h2>
            <ul className="mt-6 space-y-3.5">
              {WHY_CHOOSE_LIST.map((point) => (
                <li key={point} className="flex items-start gap-3 text-sm sm:text-base text-ink-700">
                  <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5 text-forest-700" />
                  <span>{point}</span>
                </li>
              ))}
            </ul>
            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link to="/booking" className="btn-gold">
                Book Fresh Mutton
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link to="/contact" className="btn-outline">
                Contact Our Shop
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="overflow-hidden rounded-3xl border border-cream-300 shadow-[0_24px_50px_-24px_rgba(21,52,37,0.3)]">
              <img
                src={displayCounterImg}
                alt="Curved glass chilled display counter with neatly sorted meat trays"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
