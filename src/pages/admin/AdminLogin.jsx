import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Lock, User, Eye, EyeOff, ArrowLeft, ShieldAlert } from 'lucide-react'
import { motion } from 'framer-motion'
import BrandLogo from '../../components/BrandLogo'
import { SITE_CONFIG } from '../../data/siteConfig'

// NOTE: Client-side credentials requested for local/static admin management.
// Replace with server-side authentication when connecting a backend database.
const ADMIN_USER = 'admin'
const ADMIN_PASS = '123456'

export default function AdminLogin({ onLogin }) {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = (e) => {
    e.preventDefault()
    if (username.trim() === ADMIN_USER && password === ADMIN_PASS) {
      setError('')
      onLogin()
    } else {
      setError('Invalid username or password. Please try again.')
    }
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-forest-950 px-4 py-6 text-cream-50">
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(circle_at_top_right,rgba(197,162,85,0.16),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(29,69,50,0.45),transparent_50%)]" />

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="relative w-full max-w-md"
      >
        <div className="mb-4 flex justify-center">
          <BrandLogo variant="light" size="md" asLink={false} />
        </div>

        <div className="overflow-hidden rounded-3xl border border-gold-500/25 bg-white text-ink-900 shadow-2xl">
          <div className="border-b border-cream-200 bg-cream-50 px-7 py-5 text-center">
            <p className="text-[11px] font-bold uppercase tracking-[0.22em] text-gold-600">
              Shop Management Portal
            </p>
            <h1 className="mt-1 font-serif text-3xl font-semibold text-forest-900">
              Admin Sign In
            </h1>
            <p className="mt-1 text-xs text-ink-500">
              Manage meat prices, gallery photos, nutrition guides, and customer orders.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4 px-7 py-5">
            {error && (
              <div
                role="alert"
                className="flex items-center gap-2.5 rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-semibold text-red-700"
              >
                <ShieldAlert className="h-4 w-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <div>
              <label htmlFor="admin-username" className="field-label">
                Username
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  id="admin-username"
                  type="text"
                  autoComplete="username"
                  value={username}
                  onChange={(e) => {
                    setUsername(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter username"
                  className="field-input !pl-10"
                  required
                />
              </div>
            </div>

            <div>
              <label htmlFor="admin-password" className="field-label">
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value)
                    setError('')
                  }}
                  placeholder="Enter password"
                  className="field-input !pl-10 !pr-11"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-400 transition-colors hover:text-forest-900"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-gold w-full !py-3.5 text-sm font-semibold">
              Sign In to Dashboard
            </button>

            <div className="rounded-xl border border-gold-500/30 bg-gold-100/50 p-3 text-[11px] leading-relaxed text-ink-700">
              <strong className="text-forest-900">Local Mode Notice:</strong> Changes are saved in
              this browser&apos;s storage and immediately update {SITE_CONFIG.businessName} in the
              same browser. Connect a backend database for live multi-device sync and server-side
              authentication.
            </div>
          </form>
        </div>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cream-100/80 transition-colors hover:text-gold-400"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Customer Website
          </Link>
        </div>
      </motion.div>
    </div>
  )
}
