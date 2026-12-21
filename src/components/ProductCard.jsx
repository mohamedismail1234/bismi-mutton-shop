import { Link } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { motion } from 'framer-motion'
import { SITE_CONFIG } from '../data/siteConfig'

export default function ProductCard({ product, index = 0 }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.05, 0.25) }}
      className="surface-card group flex h-full flex-col overflow-hidden"
    >
      {/* Image */}
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-200">
        <img
          src={product.image}
          alt={`${product.name} fresh cut at ${SITE_CONFIG.businessName}`}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        {product.tag && (
          <span className="absolute left-3.5 top-3.5 rounded-full bg-forest-950/88 px-3 py-1 text-[11px] font-semibold tracking-wide text-gold-400 backdrop-blur-sm">
            {product.tag}
          </span>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <h3 className="font-serif text-2xl font-semibold text-forest-900 leading-tight">
              {product.name}
            </h3>
            {product.tamilName && (
              <p className="mt-0.5 text-xs font-medium text-ink-500">{product.tamilName}</p>
            )}
          </div>
        </div>

        <p className="mt-3 text-sm leading-relaxed text-ink-700 flex-1">
          {product.shortDescription}
        </p>

        {/* Editable Sample Price & Book CTA */}
        <div className="mt-5 flex items-end justify-between gap-3 border-t border-cream-200 pt-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-ink-400">
              Sample Price
            </p>
            <p className="mt-0.5 text-lg font-bold text-forest-900">
              {SITE_CONFIG.currencySymbol}
              {product.pricePerUnit.toLocaleString('en-IN')}
              <span className="ml-1 text-xs font-medium text-ink-500">/ {product.unit}</span>
            </p>
          </div>
          <Link
            to={`/booking?cut=${encodeURIComponent(product.id)}`}
            className="btn-primary !px-4 !py-2.5 !text-xs shrink-0"
          >
            <span>Book Now</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </motion.article>
  )
}
