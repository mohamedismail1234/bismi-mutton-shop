import { Link } from 'react-router-dom'
import logoImg from '../assets/logo/bismi-logo.jpg'
import { SITE_CONFIG } from '../data/siteConfig'

export default function BrandLogo({ variant = 'dark', size = 'md', asLink = true }) {
  const isLightText = variant === 'light'
  const imgSize = size === 'lg' ? 'h-14 w-14' : size === 'sm' ? 'h-10 w-10' : 'h-11 w-11 sm:h-12 sm:w-12'

  const content = (
    <span className="inline-flex items-center gap-3 group">
      <span
        className={`${imgSize} shrink-0 overflow-hidden rounded-full border border-gold-500/60 bg-[#153425] shadow-sm transition-transform duration-300 group-hover:scale-105`}
      >
        <img
          src={logoImg}
          alt={`${SITE_CONFIG.businessName} emblem`}
          className="h-full w-full scale-[1.22] object-cover"
        />
      </span>
      <span className="flex flex-col leading-none">
        <span
          className={`font-serif text-lg sm:text-xl font-bold tracking-[0.06em] whitespace-nowrap ${
            isLightText ? 'text-cream-50' : 'text-forest-900'
          }`}
        >
          BISMI MUTTON
        </span>
        <span
          className={`mt-1 text-[10px] font-semibold uppercase tracking-[0.22em] whitespace-nowrap ${
            isLightText ? 'text-gold-400' : 'text-gold-600'
          }`}
        >
          {SITE_CONFIG.tagline}
        </span>
      </span>
    </span>
  )

  if (!asLink) return content

  return (
    <Link to="/" aria-label={`${SITE_CONFIG.businessName} — Home`} className="shrink-0">
      {content}
    </Link>
  )
}
