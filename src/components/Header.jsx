import { useEffect, useState } from 'react'
import { NavLink, Link } from 'react-router-dom'
import { Menu, X, Phone, CalendarCheck, MapPin, LogIn, User } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import BrandLogo from './BrandLogo'
import { SITE_CONFIG } from '../data/siteConfig'
import { useCustomerAuth } from '../hooks/useCustomerAuth'

const NAV_ITEMS = [
  { label: 'Home', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Gallery', to: '/gallery' },
  { label: 'Nutrition', to: '/nutrition' },
  { label: 'Contact', to: '/contact' },
  { label: 'Booking', to: '/booking' },
]

export default function Header() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const { isAuthenticated, customer } = useCustomerAuth()

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 20)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const accountTarget = isAuthenticated ? '/customer/orders' : '/customer/login'
  const accountLabel = isAuthenticated
    ? customer?.fullName?.split(' ')[0] || 'Dashboard'
    : 'Login'

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-cream-50/95 backdrop-blur-md shadow-[0_6px_24px_-14px_rgba(21,52,37,0.22)] border-b border-cream-300/80'
          : 'bg-cream-100/95 backdrop-blur-sm border-b border-cream-300/50'
      }`}
    >
      {/* Subtle utility top strip on desktop */}
      <div className="hidden md:block bg-forest-950 text-cream-100/90 text-xs">
        <div className="container-bismi flex h-8 items-center justify-between">
          <div className="flex items-center gap-5">
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-gold-400" />
              {SITE_CONFIG.address}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <span className="text-cream-100/70">Fresh morning cuts from 6:00 AM daily</span>
            <a
              href={SITE_CONFIG.phoneTel}
              className="inline-flex items-center gap-1.5 font-semibold text-gold-400 transition-colors hover:text-gold-200"
            >
              <Phone className="h-3.5 w-3.5" />
              {SITE_CONFIG.phoneRaw}
            </a>
          </div>
        </div>
      </div>

      {/* Main sticky nav bar */}
      <div className="container-bismi flex h-[74px] items-center justify-between gap-3">
        <BrandLogo variant="dark" />

        {/* Desktop navigation */}
        <nav aria-label="Primary navigation" className="hidden lg:flex items-center gap-0.5 xl:gap-1">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `relative px-2.5 xl:px-3.5 py-2 text-sm font-semibold whitespace-nowrap transition-colors ${
                  isActive ? 'text-forest-900' : 'text-ink-700 hover:text-forest-900'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <span>{item.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-active-underline"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-x-2.5 xl:inset-x-3 -bottom-0.5 h-[2px] rounded-full bg-gold-500"
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        {/* Actions */}
        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {/* Compact icon button on narrow mobile (< 640px) */}
          <Link
            to={accountTarget}
            aria-label={isAuthenticated ? 'Customer Dashboard' : 'Customer Login'}
            title={isAuthenticated ? 'Customer Dashboard' : 'Customer Login'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-forest-900/25 bg-white text-forest-900 transition-colors hover:border-forest-900 hover:bg-forest-900 hover:text-cream-50 sm:hidden"
          >
            {isAuthenticated ? <User className="h-4 w-4" /> : <LogIn className="h-4 w-4" />}
          </Link>

          {/* Visible Login / Account button on tablet & desktop */}
          <Link
            to={accountTarget}
            className="btn-outline hidden sm:inline-flex whitespace-nowrap !px-4 !py-2.5"
          >
            {isAuthenticated ? (
              <User className="h-4 w-4 text-gold-600" />
            ) : (
              <LogIn className="h-4 w-4" />
            )}
            <span>{accountLabel}</span>
          </Link>

          <Link
            to="/booking"
            className="btn-primary hidden sm:inline-flex whitespace-nowrap !px-4 xl:!px-5 !py-2.5"
          >
            <CalendarCheck className="h-4 w-4 text-gold-400" />
            <span>Book Now</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-cream-300 bg-white text-forest-900 transition-colors hover:bg-forest-900 hover:text-cream-50 lg:hidden"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Smooth Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.28, ease: 'easeInOut' }}
            className="overflow-hidden border-t border-cream-300 bg-cream-50 lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="container-bismi py-4 space-y-1">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-colors ${
                      isActive
                        ? 'bg-forest-900 text-cream-50'
                        : 'text-ink-900 hover:bg-cream-200/80'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}

              <div className="pt-3 mt-2 border-t border-cream-300 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <Link
                  to={accountTarget}
                  onClick={() => setMobileOpen(false)}
                  className="btn-primary w-full"
                >
                  {isAuthenticated ? (
                    <User className="h-4 w-4 text-gold-400" />
                  ) : (
                    <LogIn className="h-4 w-4 text-gold-400" />
                  )}
                  {isAuthenticated ? `Dashboard (${accountLabel})` : 'Login / Register'}
                </Link>
                <Link
                  to="/booking"
                  onClick={() => setMobileOpen(false)}
                  className="btn-gold w-full"
                >
                  <CalendarCheck className="h-4 w-4" />
                  Book Fresh Mutton
                </Link>
                <a href={SITE_CONFIG.phoneTel} className="btn-outline w-full sm:col-span-2">
                  <Phone className="h-4 w-4" />
                  Call {SITE_CONFIG.phoneRaw}
                </a>
              </div>
              <p className="pt-2 px-1 text-xs text-ink-500 flex items-start gap-1.5">
                <MapPin className="h-3.5 w-3.5 shrink-0 mt-0.5 text-gold-600" />
                <span>{SITE_CONFIG.address}</span>
              </p>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
