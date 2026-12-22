import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import {
  Leaf,
  ShieldCheck,
  Award,
  HeartHandshake,
  ArrowRight,
  Star,
  MessageCircle,
  CalendarCheck,
  Info,
} from 'lucide-react'
import { InstagramIcon, FacebookIcon } from '../components/SocialIcons'
import Hero from '../components/Hero'
import ProductCard from '../components/ProductCard'
import SocialPost from '../components/SocialPost'
import { IS_SAMPLE_PRICING } from '../data/products'
import { useStore } from '../hooks/useStore'
import { SOCIAL_POSTS } from '../data/socialPosts'
import { TESTIMONIALS } from '../data/testimonials'
import { SITE_CONFIG, buildWhatsAppUrl } from '../data/siteConfig'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import shopInteriorImg from '../assets/images/shop-interior.jpg'

const WHY_CHOOSE_FEATURES = [
  {
    icon: Leaf,
    title: 'Fresh Quality Meat',
    description:
      'Prepared fresh every morning so your curries, roasts, and family biryanis carry tender natural taste.',
  },
  {
    icon: ShieldCheck,
    title: 'Hygienic Processing',
    description:
      'Sanitized stainless surfaces, food-safe gloves, and chilled glass displays protect every cut from counter to parcel.',
  },
  {
    icon: Award,
    title: 'Premium Goat Meat',
    description:
      'Carefully selected cuts trimmed cleanly to your preferred size — curry cubes, chops, or whole roasts.',
  },
  {
    icon: HeartHandshake,
    title: 'Customer Satisfaction',
    description:
      'Honest weighing, friendly service on Sethu Road, and convenient advance booking ahead of peak weekends.',
  },
]

const NUTRITION_PREVIEW_IDS = ['goat-meat', 'goat-liver', 'goat-leg', 'goat-heart']

export default function Home() {
  useDocumentTitle(
    '',
    'BISMI MUTTON SHOP — Fresh & premium quality goat meat daily in Anna Nagar, Peravurani. Explore cuts, nutrition facts, gallery, and book online.'
  )

  const { featuredProducts, nutritionItems } = useStore()
  const preferredPreview = nutritionItems.filter((item) =>
    NUTRITION_PREVIEW_IDS.includes(item.id)
  )
  const nutritionPreview =
    preferredPreview.length >= 4 ? preferredPreview.slice(0, 4) : nutritionItems.slice(0, 4)
  const whatsappLink = buildWhatsAppUrl(
    `Hello ${SITE_CONFIG.businessName}, I would like to check today's fresh mutton cuts.`
  )

  return (
    <div>
      {/* A. Hero Section */}
      <Hero />

      {/* B. Why Choose BISMI? */}
      <section className="py-16 sm:py-20 lg:py-24 bg-cream-50 border-b border-cream-200">
        <div className="container-bismi">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">Our Promise</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl lg:text-5xl">
              Why Choose BISMI?
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-700 sm:text-base">
              Modern hygiene paired with the care and trust of a dedicated neighborhood butcher in
              Peravurani.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {WHY_CHOOSE_FEATURES.map((feature, idx) => {
              const Icon = feature.icon
              return (
                <motion.div
                  key={feature.title}
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.2 }}
                  transition={{ duration: 0.45, delay: idx * 0.06 }}
                  className="surface-card p-6 text-center"
                >
                  <span className="mx-auto inline-flex h-13 w-13 items-center justify-center rounded-2xl bg-forest-900 text-gold-400 shadow-sm">
                    <Icon className="h-6 w-6" />
                  </span>
                  <h3 className="mt-5 font-serif text-2xl font-semibold text-forest-900">
                    {feature.title}
                  </h3>
                  <p className="mt-2.5 text-sm leading-relaxed text-ink-700">
                    {feature.description}
                  </p>
                </motion.div>
              )
            })}
          </div>
        </div>
      </section>

      {/* C. Our Popular Meat Cuts */}
      <section className="py-16 sm:py-20 lg:py-24 bg-cream-100">
        <div className="container-bismi">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <p className="eyebrow">Daily Butcher Selection</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl lg:text-5xl">
                Our Popular Meat Cuts
              </h2>
              <p className="mt-2.5 max-w-2xl text-sm leading-relaxed text-ink-700 sm:text-base">
                Eight sought-after goat cuts prepared fresh every morning. Click any cut to
                pre-fill your online booking request.
              </p>
            </div>
            <Link to="/booking" className="btn-outline shrink-0 self-start sm:self-auto">
              Book Multiple Cuts
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {IS_SAMPLE_PRICING && (
            <div className="mt-6 flex items-center gap-2 rounded-xl border border-gold-500/35 bg-gold-100/70 px-4 py-2.5 text-xs text-ink-700">
              <Info className="h-4 w-4 shrink-0 text-gold-600" />
              <span>
                Prices displayed below are editable <strong>sample estimates</strong> for planning.
                Final daily rates are confirmed directly by {SITE_CONFIG.businessName}.
              </span>
            </div>
          )}

          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {featuredProducts.map((product, idx) => (
              <ProductCard key={product.id} product={product} index={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* D. About Our Shop Preview */}
      <section className="overflow-x-hidden py-16 sm:py-20 lg:py-24 bg-white border-y border-cream-200">
        <div className="container-bismi grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-14">
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4 }}
            className="lg:col-span-6"
          >
            <div className="relative overflow-hidden rounded-3xl border border-cream-300 shadow-[0_24px_50px_-24px_rgba(21,52,37,0.3)]">
              <img
                src={shopInteriorImg}
                alt="Inside BISMI MUTTON SHOP spotless chilled glass display counter"
                loading="lazy"
                className="aspect-[4/3] w-full object-cover"
              />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.4, delay: 0.08 }}
            className="lg:col-span-6"
          >
            <p className="eyebrow">About Our Shop</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-forest-900 sm:text-4xl lg:text-5xl">
              Crafted for Cleanliness, Trusted by Peravurani Families
            </h2>
            <p className="mt-5 text-base leading-relaxed text-ink-700">
              Located on Sethu Road in Anna Nagar, Peravurani,{' '}
              <strong className="text-forest-900">{SITE_CONFIG.businessName}</strong> was built
              around a simple belief: buying fresh mutton for your home should always feel clean,
              transparent, and dependable.
            </p>
            <p className="mt-4 text-sm leading-relaxed text-ink-700 sm:text-base">
              Every morning, we prepare fresh cuts behind spotless glass counters using sanitized
              tools, honest scales, and attentive custom slicing — whether you need everyday curry
              cubes, weekend biryani pieces, or delicate specialty cuts.
            </p>

            <div className="mt-8 flex flex-wrap gap-3.5">
              <Link to="/about" className="btn-primary">
                Read More About Us
                <ArrowRight className="h-4 w-4 text-gold-400" />
              </Link>
              <Link to="/gallery" className="btn-outline">
                View Shop Gallery
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* E. Goat Meat Nutrition Preview */}
      <section className="py-16 sm:py-20 lg:py-24 bg-forest-950 text-cream-50">
        <div className="container-bismi">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div className="max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-gold-400">
                Smart Food Knowledge
              </p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-white sm:text-4xl lg:text-5xl">
                Know the Nutrition Behind Every Cut
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-cream-100/80 sm:text-base">
                Goat meat naturally offers lean protein alongside iron, zinc, vitamin B12, and
                selenium. Explore approximate per-100g raw reference values across eight cuts.
              </p>
            </div>
            <Link to="/nutrition" className="btn-gold shrink-0 self-start sm:self-auto">
              Explore Nutrition Details
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {nutritionPreview.map((item, idx) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 18 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
                className="overflow-hidden rounded-2xl border border-cream-100/14 bg-forest-900/90"
              >
                <div className="aspect-[4/3] w-full overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.name}
                    loading="lazy"
                    className="h-full w-full object-cover"
                  />
                </div>
                <div className="p-5">
                  <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-gold-400">
                    {item.category} &bull; Per 100g Raw (Approx.)
                  </p>
                  <h3 className="mt-1 font-serif text-2xl font-semibold text-white">{item.name}</h3>
                  <dl className="mt-4 grid grid-cols-3 gap-2 border-t border-cream-100/12 pt-3 text-xs">
                    <div>
                      <dt className="text-cream-100/60">Protein</dt>
                      <dd className="font-bold text-gold-400">{item.metrics.protein}</dd>
                    </div>
                    <div>
                      <dt className="text-cream-100/60">Fat</dt>
                      <dd className="font-bold text-white">{item.metrics.fat}</dd>
                    </div>
                    <div>
                      <dt className="text-cream-100/60">Iron</dt>
                      <dd className="font-bold text-white">{item.metrics.iron}</dd>
                    </div>
                  </dl>
                </div>
              </motion.div>
            ))}
          </div>
          <p className="mt-6 text-xs text-cream-100/60">
            Educational reference only — values are approximate per 100 g raw edible portion and
            vary with trimming and cooking method.
          </p>
        </div>
      </section>

      {/* F. Social Media Integration */}
      <section className="py-16 sm:py-20 lg:py-24 bg-cream-100">
        <div className="container-bismi">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <p className="eyebrow">Fresh Updates &amp; Festival Offers</p>
              <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl lg:text-5xl">
                Follow {SITE_CONFIG.businessName}
              </h2>
              <p className="mt-2.5 max-w-xl text-sm leading-relaxed text-ink-700 sm:text-base">
                Daily morning availability notes, festival pre-booking announcements, and behind
                the counter highlights from our shop.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <a
                href={SITE_CONFIG.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-primary !px-5 !py-2.5 !text-xs"
              >
                <InstagramIcon className="h-4 w-4 text-gold-400" />
                Instagram
              </a>
              <a
                href={SITE_CONFIG.socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline !px-5 !py-2.5 !text-xs"
              >
                <FacebookIcon className="h-4 w-4" />
                Facebook
              </a>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-gold !px-5 !py-2.5 !text-xs"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp
              </a>
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {SOCIAL_POSTS.map((post, idx) => (
              <SocialPost key={post.id} post={post} index={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* G. Customer Reviews */}
      <section className="py-16 sm:py-20 lg:py-24 bg-cream-50 border-t border-cream-200">
        <div className="container-bismi">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">Customer Voices</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl lg:text-5xl">
              What Our Customers Say
            </h2>
            <p className="mt-2.5 text-xs font-medium uppercase tracking-[0.12em] text-ink-400">
              Sample testimonials displayed until live customer reviews are added
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-3">
            {TESTIMONIALS.map((review, idx) => (
              <motion.blockquote
                key={review.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="surface-card flex flex-col p-6 sm:p-7"
              >
                <div className="flex items-center gap-1" aria-label={`${review.rating} out of 5 stars`}>
                  {Array.from({ length: review.rating }).map((_, i) => (
                    <Star key={i} className="h-4 w-4 fill-gold-500 text-gold-500" />
                  ))}
                  <span className="ml-auto rounded-full bg-cream-200 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-ink-500">
                    Sample Review
                  </span>
                </div>
                <p className="mt-4 flex-1 text-sm leading-relaxed text-ink-700 italic">
                  &ldquo;{review.quote}&rdquo;
                </p>
                <footer className="mt-6 border-t border-cream-200 pt-4">
                  <p className="font-serif text-xl font-semibold text-forest-900">{review.name}</p>
                  <p className="text-xs text-ink-500">
                    {review.location} &bull; Ordered: {review.cutOrdered}
                  </p>
                </footer>
              </motion.blockquote>
            ))}
          </div>
        </div>
      </section>

      {/* H. Call to Action */}
      <section className="py-16 sm:py-20 bg-cream-100">
        <div className="container-bismi">
          <div className="relative overflow-hidden rounded-3xl bg-forest-900 px-6 py-14 text-center text-cream-50 shadow-[0_24px_60px_-24px_rgba(12,31,22,0.55)] sm:px-12 sm:py-16">
            <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(197,162,85,0.22),transparent_48%)]" />
            <div className="relative mx-auto max-w-2xl">
              <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
                {SITE_CONFIG.businessName} &bull; Peravurani
              </p>
              <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight text-white sm:text-5xl">
                Fresh Mutton Is Just One Booking Away!
              </h2>
              <p className="mt-4 text-sm leading-relaxed text-cream-100/85 sm:text-base">
                Pick your preferred cuts, choose a morning or evening pickup slot, and confirm
                instantly via WhatsApp — no online payment required.
              </p>
              <div className="mt-8 flex flex-col justify-center gap-3.5 sm:flex-row">
                <Link to="/booking" className="btn-gold !px-8 !py-3.5 text-sm sm:text-base">
                  <CalendarCheck className="h-4.5 w-4.5" />
                  Book Your Order Now
                </Link>
                <a href={SITE_CONFIG.phoneTel} className="btn-outline-light !px-8 !py-3.5 text-sm sm:text-base">
                  Call {SITE_CONFIG.phoneRaw}
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
