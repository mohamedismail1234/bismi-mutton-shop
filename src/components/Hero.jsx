import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, CalendarCheck, ShieldCheck, Sparkles, Clock } from 'lucide-react'
import heroImg from '../assets/images/hero-mutton.jpg'
import { SITE_CONFIG } from '../data/siteConfig'

export default function Hero() {
  return (
    <section className="relative overflow-hidden bg-forest-950 text-cream-50">
      {/* Full-bleed background photograph */}
      <img
        src={heroImg}
        alt="Freshly cut premium goat meat arranged on a walnut butcher block with curry leaves and peppercorns"
        className="absolute inset-0 h-full w-full object-cover object-[72%_center] opacity-90"
      />

      {/* Directional deep-forest scrim for effortless text readability */}
      <div className="absolute inset-0 bg-gradient-to-r from-[#0C1F16]/95 via-[#0C1F16]/78 to-[#0C1F16]/30" />
      <div className="absolute inset-x-0 bottom-0 h-28 bg-gradient-to-t from-[#0C1F16]/85 to-transparent" />

      <div className="container-bismi relative z-10 py-20 sm:py-24 lg:py-32">
        <div className="max-w-2xl">
          <motion.p
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="text-xs font-bold uppercase tracking-[0.26em] text-gold-400"
          >
            {SITE_CONFIG.businessName} &bull; {SITE_CONFIG.shortAddress}
          </motion.p>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.08 }}
            className="mt-4 font-serif text-4xl font-semibold leading-[1.08] tracking-[-0.02em] text-white sm:text-5xl lg:text-6xl"
          >
            Fresh &amp; Premium Quality Mutton, Every Day!
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.16 }}
            className="mt-6 max-w-xl text-base leading-relaxed text-cream-100/88 sm:text-lg"
          >
            Hand-selected goat meat dressed each morning, trimmed hygienically to your preferred
            cut, and kept chilled on spotless counters — ready for your family kitchen in
            Peravurani.
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.24 }}
            className="mt-8 flex flex-col gap-3.5 sm:flex-row sm:items-center"
          >
            <Link to="/booking" className="btn-gold !px-7 !py-3.5 text-sm sm:text-base">
              <CalendarCheck className="h-4.5 w-4.5" />
              Book Fresh Mutton
            </Link>
            <Link to="/about" className="btn-outline-light !px-7 !py-3.5 text-sm sm:text-base">
              Explore Our Shop
              <ArrowRight className="h-4 w-4" />
            </Link>
          </motion.div>

          {/* Subtle grounded trust row */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.7, delay: 0.36 }}
            className="mt-12 grid grid-cols-1 gap-4 border-t border-cream-100/18 pt-6 sm:grid-cols-3"
          >
            <div className="flex items-center gap-2.5 text-sm text-cream-100/90">
              <Clock className="h-4 w-4 shrink-0 text-gold-400" />
              <span>Fresh cut from 6:00 AM</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-cream-100/90">
              <ShieldCheck className="h-4 w-4 shrink-0 text-gold-400" />
              <span>Hygienic stainless prep</span>
            </div>
            <div className="flex items-center gap-2.5 text-sm text-cream-100/90">
              <Sparkles className="h-4 w-4 shrink-0 text-gold-400" />
              <span>Custom curry &amp; biryani cuts</span>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  )
}
