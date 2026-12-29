import { useCallback, useEffect, useState } from 'react'
import { Link, NavLink, Outlet } from 'react-router-dom'
import {
  Bell,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  HelpCircle,
  LogOut,
  Menu,
  Package,
  User,
  X,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import logoImg from '../assets/logo/bismi-logo.jpg'
import { SITE_CONFIG } from '../data/siteConfig'
import { useCustomerAuth } from '../hooks/useCustomerAuth'
import { clearStoredCustomerToken } from '../services/apiClient'
import { fetchCustomerOrders } from '../services/customerService'
import ConfirmDialog from '../components/customer/ConfirmDialog'

const SIDEBAR_ITEMS = [
  { label: 'My Profile', to: '/customer/profile', icon: User },
  { label: 'My Orders', to: '/customer/orders', icon: Package },
  { label: 'Help & Support', to: '/customer/support', icon: HelpCircle },
]

function getInitials(name) {
  const parts = String(name || 'C').trim().split(/\s+/)
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
}

export default function CustomerDashboardLayout() {
  const { customer } = useCustomerAuth()

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [logoutOpen, setLogoutOpen] = useState(false)
  const [recentOrders, setRecentOrders] = useState([])
  const [toast, setToast] = useState(null)

  const notify = useCallback((message, tone = 'success') => {
    const id = Date.now()
    setToast({ id, message, tone })
    window.setTimeout(() => {
      setToast((prev) => (prev?.id === id ? null : prev))
    }, 3400)
  }, [])

  useEffect(() => {
    let active = true
    fetchCustomerOrders()
      .then((res) => {
        if (active) setRecentOrders((res.orders || []).slice(0, 4))
      })
      .catch(() => {
        if (active) setRecentOrders([])
      })
    return () => {
      active = false
    }
  }, [customer?.customerId])

  const handleConfirmLogout = () => {
    clearStoredCustomerToken()
    setLogoutOpen(false)
    window.location.replace('/')
  }

  const avatarEl = customer?.profilePicture ? (
    <img
      src={customer.profilePicture}
      alt={customer.fullName}
      className="h-9 w-9 rounded-full border-2 border-[#C5A255] object-cover"
    />
  ) : (
    <span className="inline-flex h-9 w-9 items-center justify-center rounded-full border-2 border-[#C5A255] bg-[#6B1220] text-xs font-bold text-white">
      {getInitials(customer?.fullName)}
    </span>
  )

  const renderSidebar = (isMobile = false) => (
    <div className="flex h-full flex-col bg-gradient-to-b from-[#4A0D16] via-[#5E101C] to-[#3B0A11] text-white">
      {/* Brand */}
      <div className="flex items-center justify-between border-b border-white/10 px-5 py-5">
        <Link
          to="/"
          onClick={() => isMobile && setMobileMenuOpen(false)}
          className="flex items-center gap-3"
        >
          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-full border border-[#C5A255] bg-[#153425]">
            <img
              src={logoImg}
              alt={`${SITE_CONFIG.businessName} emblem`}
              className="h-full w-full scale-[1.22] object-cover"
            />
          </span>
          <span className="leading-none">
            <span className="block font-serif text-lg font-bold tracking-wide text-white">
              BISMI MUTTON
            </span>
            <span className="mt-1 block text-[10px] font-semibold uppercase tracking-[0.2em] text-[#D8B970]">
              Customer Portal
            </span>
          </span>
        </Link>
        {isMobile && (
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Nav links */}
      <nav aria-label="Customer dashboard menu" className="flex-1 space-y-1.5 px-3 py-5">
        {SIDEBAR_ITEMS.map((item) => {
          const Icon = item.icon
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => isMobile && setMobileMenuOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                  isActive
                    ? 'bg-[#C5A255] text-[#2D080E] shadow-sm'
                    : 'text-white/85 hover:bg-white/10 hover:text-white'
                }`
              }
            >
              <Icon className="h-4.5 w-4.5 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          )
        })}

        <button
          type="button"
          onClick={() => {
            if (isMobile) setMobileMenuOpen(false)
            setLogoutOpen(true)
          }}
          className="flex w-full items-center gap-3 rounded-xl px-4 py-3 text-sm font-semibold text-white/85 transition-all hover:bg-red-950/60 hover:text-white"
        >
          <LogOut className="h-4.5 w-4.5 shrink-0" />
          <span>Logout</span>
        </button>
      </nav>

      {/* Bottom quick link */}
      <div className="border-t border-white/10 p-4 space-y-2">
        <Link
          to="/booking"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-[#6B1220] transition-colors hover:bg-[#F8F2DF]"
        >
          Book Fresh Mutton
        </Link>
        <Link
          to="/"
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-white/20 px-4 py-2 text-xs font-semibold text-white/85 transition-colors hover:border-[#D8B970] hover:text-[#D8B970]"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Back to Website
        </Link>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-[#F5F5F7] text-neutral-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64 lg:shadow-xl">
        {renderSidebar(false)}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] lg:hidden"
          >
            <motion.aside
              initial={{ x: -272 }}
              animate={{ x: 0 }}
              exit={{ x: -272 }}
              transition={{ duration: 0.22 }}
              onClick={(e) => e.stopPropagation()}
              className="h-full w-64 shadow-2xl"
            >
              {renderSidebar(true)}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-neutral-200 bg-white/95 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open dashboard menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-neutral-200 bg-neutral-50 text-[#6B1220] lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link to="/" className="flex items-center gap-2 lg:hidden">
              <img
                src={logoImg}
                alt={SITE_CONFIG.businessName}
                className="h-8 w-8 rounded-full border border-[#C5A255] object-cover"
              />
              <span className="font-serif text-base font-bold text-[#6B1220]">BISMI</span>
            </Link>

            <div className="hidden lg:block">
              <p className="text-xs font-medium text-neutral-400">Welcome back,</p>
              <p className="text-sm font-bold text-[#4A0D16] leading-tight">
                {customer?.fullName || 'Customer'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Notification Bell */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="Order notifications"
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-full border border-neutral-200 bg-neutral-50 text-[#6B1220] transition-colors hover:border-[#C5A255] hover:bg-[#F8F2DF]"
              >
                <Bell className="h-4.5 w-4.5" />
                {recentOrders.length > 0 && (
                  <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#C5A255]" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.98 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.98 }}
                    transition={{ duration: 0.15 }}
                    className="absolute right-0 mt-2 w-72 overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-xl"
                  >
                    <div className="flex items-center justify-between border-b border-neutral-100 bg-[#FAFAFB] px-4 py-3">
                      <span className="text-xs font-bold uppercase tracking-wider text-[#4A0D16]">
                        Recent Updates
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotifOpen(false)}
                        className="text-neutral-400 hover:text-neutral-700"
                        aria-label="Close notifications"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                    {recentOrders.length === 0 ? (
                      <p className="px-4 py-6 text-center text-xs text-neutral-500">
                        No order notifications yet.
                      </p>
                    ) : (
                      <ul className="divide-y divide-neutral-100">
                        {recentOrders.map((ord) => (
                          <li key={ord.orderId}>
                            <Link
                              to="/customer/orders"
                              onClick={() => setNotifOpen(false)}
                              className="block px-4 py-3 transition-colors hover:bg-[#FAFAFB]"
                            >
                              <p className="text-xs font-bold text-[#6B1220]">{ord.orderId}</p>
                              <p className="mt-0.5 text-xs text-neutral-600">
                                Status: <span className="font-semibold">{ord.status}</span>
                              </p>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Profile Avatar */}
            <Link
              to="/customer/profile"
              className="flex items-center gap-2.5 rounded-full border border-neutral-200 bg-white py-1 pl-1 pr-3 transition-colors hover:border-[#C5A255]"
            >
              {avatarEl}
              <span className="hidden max-w-[120px] truncate text-xs font-semibold text-neutral-800 sm:inline">
                {customer?.fullName || 'My Profile'}
              </span>
            </Link>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          <div className="mx-auto max-w-6xl">
            <Outlet context={{ notify }} />
          </div>
        </main>
      </div>

      {/* Logout Confirmation */}
      <ConfirmDialog
        open={logoutOpen}
        title="Confirm Logout"
        description="Are you sure you want to sign out of your BISMI MUTTON SHOP customer account? You will need to sign in again to access your orders."
        confirmLabel="Yes, Logout"
        cancelLabel="Stay Signed In"
        confirmTone="maroon"
        onConfirm={handleConfirmLogout}
        onClose={() => setLogoutOpen(false)}
      />

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className={`fixed bottom-5 right-5 z-[120] inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-semibold shadow-xl ${
              toast.tone === 'error'
                ? 'bg-red-700 text-white'
                : 'border border-[#C5A255]/50 bg-[#4A0D16] text-white'
            }`}
          >
            {toast.tone === 'error' ? (
              <AlertCircle className="h-4 w-4 text-white" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-[#D8B970]" />
            )}
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
