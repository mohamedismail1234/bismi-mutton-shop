import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  LayoutDashboard,
  Tag,
  Images,
  HeartPulse,
  ClipboardList,
  LogOut,
  ExternalLink,
  Menu,
  X,
  RotateCcw,
  CheckCircle2,
  TrendingUp,
  Clock,
  ShoppingBag,
  ArrowRight,
  Users,
} from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import BrandLogo from '../../components/BrandLogo'
import AdminLogin from './AdminLogin'
import AdminProductsTab from '../../components/admin/AdminProductsTab'
import AdminGalleryTab from '../../components/admin/AdminGalleryTab'
import AdminNutritionTab from '../../components/admin/AdminNutritionTab'
import AdminOrdersTab from '../../components/admin/AdminOrdersTab'
import AdminCustomersTab from '../../components/admin/AdminCustomersTab'
import { useStore } from '../../hooks/useStore'
import { SITE_CONFIG } from '../../data/siteConfig'
import { ADMIN_TOKEN_STORAGE_KEY, getApiBaseUrl } from '../../services/emailService'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const AUTH_SESSION_KEY = 'bismi_admin_authenticated_v1'

const NAV_TABS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'products', label: 'Meat Prices', icon: Tag },
  { id: 'gallery', label: 'Gallery Posts', icon: Images },
  { id: 'nutrition', label: 'Nutrition Posts', icon: HeartPulse },
  { id: 'orders', label: 'Orders', icon: ClipboardList },
  { id: 'customers', label: 'Customer Logins', icon: Users },
]

export default function AdminPage() {
  useDocumentTitle('Admin Panel', 'Manage BISMI MUTTON SHOP prices, gallery, nutrition guides, and orders.')

  const [isAuthenticated, setIsAuthenticated] = useState(() => {
    try {
      const hasSession = sessionStorage.getItem(AUTH_SESSION_KEY) === 'true'
      if (!hasSession) return false
      if (getApiBaseUrl() && !sessionStorage.getItem(ADMIN_TOKEN_STORAGE_KEY)) return false
      return true
    } catch {
      return false
    }
  })
  const [activeTab, setActiveTab] = useState('overview')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [toast, setToast] = useState(null)

  const {
    products,
    galleryItems,
    nutritionItems,
    orders,
    dbSynced,
    refreshCatalog,
    refreshOrders,
    resetCatalogToDefaults,
  } = useStore()

  useEffect(() => {
    if (isAuthenticated) {
      refreshCatalog()
      refreshOrders()
    }
  }, [isAuthenticated, refreshCatalog, refreshOrders])

  const showToast = (message, tone = 'success') => {
    setToast({ message, tone, id: Date.now() })
    window.setTimeout(() => {
      setToast((prev) => (prev && Date.now() - prev.id >= 2900 ? null : prev))
    }, 3000)
  }

  const handleLogin = (token = '') => {
    try {
      sessionStorage.setItem(AUTH_SESSION_KEY, 'true')
      if (token) {
        sessionStorage.setItem(ADMIN_TOKEN_STORAGE_KEY, token)
      }
    } catch {
      // Non-fatal
    }
    setIsAuthenticated(true)
  }

  const handleLogout = () => {
    try {
      sessionStorage.removeItem(AUTH_SESSION_KEY)
      sessionStorage.removeItem(ADMIN_TOKEN_STORAGE_KEY)
    } catch {
      // Non-fatal
    }
    setIsAuthenticated(false)
    setActiveTab('overview')
  }

  const handleResetDefaults = async () => {
    if (
      !window.confirm(
        'Reset Meat Prices, Gallery Posts, and Nutrition Posts back to original defaults in MongoDB? Your customer orders will be kept.'
      )
    ) {
      return
    }
    try {
      await resetCatalogToDefaults()
      showToast('Catalog, gallery, and nutrition restored to defaults.')
    } catch (err) {
      showToast(err.message || 'Could not reset catalog defaults.', 'error')
    }
  }

  const stats = useMemo(() => {
    const pendingOrders = orders.filter((o) => o.status === 'Pending Shop Confirmation').length
    const activeOrdersValue = orders
      .filter((o) => o.status !== 'Cancelled')
      .reduce((sum, o) => sum + Number(o.confirmedTotal ?? o.estimatedTotal ?? 0), 0)
    const availableCuts = products.filter((p) => p.available !== false).length
    return {
      totalOrders: orders.length,
      pendingOrders,
      activeOrdersValue,
      availableCuts,
      totalCuts: products.length,
      galleryCount: galleryItems.length,
      nutritionCount: nutritionItems.length,
    }
  }, [orders, products, galleryItems, nutritionItems])

  if (!isAuthenticated) {
    return <AdminLogin onLogin={handleLogin} />
  }

  const activeNav = NAV_TABS.find((t) => t.id === activeTab) || NAV_TABS[0]

  const renderSidebarContent = () => (
    <div className="flex h-full flex-col bg-forest-950 text-cream-100">
      <div className="border-b border-cream-100/10 px-5 py-5">
        <BrandLogo variant="light" size="sm" asLink={false} />
        <p className="mt-2.5 text-[10px] font-bold uppercase tracking-[0.22em] text-gold-400">
          Admin Control Panel
        </p>
      </div>

      <nav className="flex-1 space-y-1 px-3 py-5" aria-label="Admin sections">
        {NAV_TABS.map((tab) => {
          const Icon = tab.icon
          const active = activeTab === tab.id
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setActiveTab(tab.id)
                setMobileMenuOpen(false)
              }}
              className={`flex w-full items-center justify-between rounded-xl px-4 py-3 text-sm font-semibold transition-all ${
                active
                  ? 'bg-gold-500 text-forest-950 shadow-sm'
                  : 'text-cream-100/80 hover:bg-forest-900 hover:text-white'
              }`}
            >
              <span className="inline-flex items-center gap-3">
                <Icon className="h-4.5 w-4.5" />
                {tab.label}
              </span>
              {tab.id === 'orders' && stats.pendingOrders > 0 && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${
                    active ? 'bg-forest-950 text-gold-400' : 'bg-gold-500 text-forest-950'
                  }`}
                >
                  {stats.pendingOrders}
                </span>
              )}
            </button>
          )
        })}
      </nav>

      <div className="space-y-2 border-t border-cream-100/10 px-3 py-4">
        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-cream-100/20 px-4 py-2.5 text-xs font-semibold text-cream-100 transition-colors hover:border-gold-400 hover:text-gold-400"
        >
          <ExternalLink className="h-3.5 w-3.5" />
          Open User Site
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-forest-900 px-4 py-2.5 text-xs font-semibold text-cream-100/80 transition-colors hover:bg-red-900/60 hover:text-white"
        >
          <LogOut className="h-3.5 w-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  )

  return (
    <div className="flex min-h-screen bg-cream-100 text-ink-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64 lg:shadow-xl">
        {renderSidebarContent()}
      </aside>

      {/* Mobile Sidebar Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-forest-950/70 backdrop-blur-sm lg:hidden"
            onClick={() => setMobileMenuOpen(false)}
          >
            <motion.aside
              initial={{ x: -280 }}
              animate={{ x: 0 }}
              exit={{ x: -280 }}
              transition={{ duration: 0.24 }}
              className="relative h-full w-64 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close sidebar"
                className="absolute right-3 top-4 inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest-900 text-cream-100"
              >
                <X className="h-4 w-4" />
              </button>
              {renderSidebarContent()}
            </motion.aside>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col lg:pl-64">
        {/* Sticky Admin Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-cream-300 bg-white/95 px-4 backdrop-blur-md sm:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin menu"
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-cream-300 bg-cream-50 text-forest-900 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="font-serif text-2xl font-semibold text-forest-900 leading-none">
                {activeNav.label}
              </h1>
              <p className="mt-0.5 text-[11px] text-ink-500 hidden sm:block">
                {SITE_CONFIG.businessName} &bull;{' '}
                {dbSynced ? 'Synced live with MongoDB' : 'Connecting to database...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link to="/" className="btn-outline !hidden sm:!inline-flex !px-4 !py-2 !text-xs">
              <ExternalLink className="h-3.5 w-3.5" />
              View Site
            </Link>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 rounded-full border border-cream-300 bg-cream-50 px-3.5 py-2 text-xs font-semibold text-ink-700 transition-colors hover:bg-forest-900 hover:text-cream-50 lg:hidden"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign Out
            </button>
          </div>
        </header>

        {/* Body */}
        <main className="flex-1 px-4 py-6 sm:px-8 sm:py-8">
          {activeTab === 'overview' && (
            <div className="space-y-8">
              {/* KPI Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                      Total Orders
                    </span>
                    <ShoppingBag className="h-5 w-5 text-forest-800" />
                  </div>
                  <p className="mt-3 font-serif text-4xl font-bold text-forest-900">
                    {stats.totalOrders}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">Bookings saved in MongoDB</p>
                </div>

                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                      Pending Confirm
                    </span>
                    <Clock className="h-5 w-5 text-gold-600" />
                  </div>
                  <p className="mt-3 font-serif text-4xl font-bold text-gold-600">
                    {stats.pendingOrders}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">Awaiting WhatsApp / call confirmation</p>
                </div>

                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                      Order Value
                    </span>
                    <TrendingUp className="h-5 w-5 text-forest-700" />
                  </div>
                  <p className="mt-3 font-serif text-4xl font-bold text-forest-900">
                    {SITE_CONFIG.currencySymbol}
                    {Math.round(stats.activeOrdersValue).toLocaleString('en-IN')}
                  </p>
                  <p className="mt-1 text-xs text-ink-500">Non-cancelled bookings total</p>
                </div>

                <div className="surface-card p-5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-ink-500">
                      Active Cuts
                    </span>
                    <Tag className="h-5 w-5 text-forest-800" />
                  </div>
                  <p className="mt-3 font-serif text-4xl font-bold text-forest-900">
                    {stats.availableCuts}
                    <span className="text-xl font-medium text-ink-400"> / {stats.totalCuts}</span>
                  </p>
                  <p className="mt-1 text-xs text-ink-500">
                    {stats.galleryCount} gallery photos &bull; {stats.nutritionCount} nutrition posts
                  </p>
                </div>
              </div>

              {/* Quick Management Cards */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {[
                  {
                    id: 'products',
                    title: 'Update Meat Prices',
                    desc: 'Edit daily ₹/kg or ₹/piece rates and stock status.',
                    count: `${stats.totalCuts} Cuts`,
                    icon: Tag,
                  },
                  {
                    id: 'gallery',
                    title: 'Manage Gallery',
                    desc: 'Upload shop photos, edit captions, or remove images.',
                    count: `${stats.galleryCount} Photos`,
                    icon: Images,
                  },
                  {
                    id: 'nutrition',
                    title: 'Edit Nutrition Posts',
                    desc: 'Update macros, vitamins, and balanced diet notes.',
                    count: `${stats.nutritionCount} Guides`,
                    icon: HeartPulse,
                  },
                  {
                    id: 'orders',
                    title: 'Manage Orders',
                    desc: 'Review bookings, confirm prices, send email confirmations.',
                    count: `${stats.pendingOrders} Pending`,
                    icon: ClipboardList,
                  },
                  {
                    id: 'customers',
                    title: 'Customer Logins',
                    desc: 'View Google, Facebook & mobile login data.',
                    count: 'Live DB',
                    icon: Users,
                  },
                ].map((card) => {
                  const Icon = card.icon
                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setActiveTab(card.id)}
                      className="surface-card group flex flex-col p-5 text-left"
                    >
                      <div className="flex w-full items-center justify-between">
                        <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
                          <Icon className="h-5 w-5" />
                        </span>
                        <span className="rounded-full bg-cream-200 px-2.5 py-0.5 text-[11px] font-semibold text-forest-900">
                          {card.count}
                        </span>
                      </div>
                      <h2 className="mt-4 font-serif text-2xl font-semibold text-forest-900">
                        {card.title}
                      </h2>
                      <p className="mt-1 flex-1 text-xs leading-relaxed text-ink-700">{card.desc}</p>
                      <span className="mt-4 inline-flex items-center gap-1 text-xs font-semibold text-forest-800 group-hover:text-gold-600">
                        Open Section
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </button>
                  )
                })}
              </div>

              {/* Recent Orders Preview */}
              <div className="surface-card overflow-hidden">
                <div className="flex items-center justify-between border-b border-cream-200 px-6 py-4">
                  <h2 className="font-serif text-2xl font-semibold text-forest-900">
                    Recent Bookings
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('orders')}
                    className="text-xs font-semibold text-forest-800 hover:text-gold-600"
                  >
                    View All Orders &rarr;
                  </button>
                </div>
                {orders.length === 0 ? (
                  <div className="px-6 py-10 text-center text-sm text-ink-500">
                    No customer booking requests yet. Orders submitted on{' '}
                    <Link to="/booking" className="font-semibold text-forest-900 underline">
                      /booking
                    </Link>{' '}
                    will appear here automatically.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[600px] text-left text-sm">
                      <thead className="bg-cream-50 text-[11px] uppercase tracking-wider text-ink-500">
                        <tr>
                          <th className="px-6 py-3 font-semibold">Ref</th>
                          <th className="px-4 py-3 font-semibold">Customer</th>
                          <th className="px-4 py-3 font-semibold">Qty</th>
                          <th className="px-4 py-3 font-semibold">Amount</th>
                          <th className="px-6 py-3 font-semibold">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-cream-200">
                        {orders.slice(0, 5).map((order) => (
                          <tr key={order.reference} className="hover:bg-cream-50/70">
                            <td className="px-6 py-3 font-mono text-xs font-bold text-forest-900">
                              {order.reference}
                            </td>
                            <td className="px-4 py-3">
                              <span className="font-semibold text-ink-900">
                                {order.customerName}
                              </span>
                              <span className="block text-xs text-ink-500">{order.mobile}</span>
                            </td>
                            <td className="px-4 py-3 text-xs text-ink-700">
                              {order.totalSummaryText}
                            </td>
                            <td className="px-4 py-3 font-semibold text-forest-900">
                              {SITE_CONFIG.currencySymbol}
                              {Math.round(order.confirmedTotal ?? order.estimatedTotal ?? 0).toLocaleString('en-IN')}
                            </td>
                            <td className="px-6 py-3">
                              <span className="inline-flex rounded-full bg-cream-200 px-2.5 py-1 text-[11px] font-semibold text-forest-900">
                                {order.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {/* Reset & Notice */}
              <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-gold-500/35 bg-gold-100/50 p-5 sm:flex-row sm:items-center">
                <p className="text-xs leading-relaxed text-ink-700">
                  <strong className="text-forest-900">MongoDB Cloud Storage:</strong> Meat prices,
                  gallery photos, nutrition guides, orders, contact inquiries, and customer logins
                  are saved directly to MongoDB and synced live across all customers&apos; devices.
                </p>
                <button
                  type="button"
                  onClick={handleResetDefaults}
                  className="btn-outline shrink-0 !px-4 !py-2 !text-xs"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Reset Default Content
                </button>
              </div>
            </div>
          )}

          {activeTab === 'products' && <AdminProductsTab onNotify={showToast} />}
          {activeTab === 'gallery' && <AdminGalleryTab onNotify={showToast} />}
          {activeTab === 'nutrition' && <AdminNutritionTab onNotify={showToast} />}
          {activeTab === 'orders' && <AdminOrdersTab onNotify={showToast} />}
          {activeTab === 'customers' && <AdminCustomersTab onNotify={showToast} />}
        </main>
      </div>

      {/* Floating Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 16 }}
            role="status"
            className={`fixed bottom-5 right-5 z-[110] inline-flex items-center gap-2 rounded-full px-5 py-3 text-xs font-semibold shadow-xl ${
              toast.tone === 'error'
                ? 'bg-red-700 text-white'
                : 'bg-forest-900 text-cream-50 border border-gold-500/40'
            }`}
          >
            <CheckCircle2 className="h-4 w-4 text-gold-400" />
            <span>{toast.message}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
