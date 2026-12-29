import { useEffect, useState } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, Lock, Mail, Phone, ShieldCheck, User } from 'lucide-react'
import { motion } from 'framer-motion'
import logoImg from '../../assets/logo/bismi-logo.jpg'
import { SITE_CONFIG } from '../../data/siteConfig'
import { useCustomerAuth } from '../../hooks/useCustomerAuth'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'
import { buildOAuthStartUrl, fetchOAuthProviders } from '../../services/customerService'
import {
  FacebookIcon,
  GoogleIcon,
  InstagramIcon,
} from '../../components/customer/SocialProviderIcons'

const PROVIDER_ENV_HINT = {
  google: 'GOOGLE_CLIENT_ID & GOOGLE_CLIENT_SECRET',
  facebook: 'FACEBOOK_APP_ID & FACEBOOK_APP_SECRET',
  instagram: 'INSTAGRAM_APP_ID & INSTAGRAM_APP_SECRET',
}

export default function CustomerAuthPage() {
  useDocumentTitle('Customer Sign In', 'Sign in or create your BISMI MUTTON SHOP customer account.')

  const { isAuthenticated, loading, login, register, loginWithToken } = useCustomerAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const redirectTo = location.state?.from || '/customer/orders'

  const [mode, setMode] = useState('login')
  const [fullName, setFullName] = useState('')
  const [mobile, setMobile] = useState('')
  const [email, setEmail] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState(() => {
    const params = new URLSearchParams(window.location.search)
    return params.get('oauth_error') || ''
  })
  const [submitting, setSubmitting] = useState(false)
  const [oauthCompleting, setOauthCompleting] = useState(() =>
    window.location.hash.includes('oauth_token=')
  )
  const [providers, setProviders] = useState({ google: false, facebook: false, instagram: false })
  const [providersLoaded, setProvidersLoaded] = useState(false)

  useEffect(() => {
    let active = true
    fetchOAuthProviders()
      .then((data) => {
        if (active) setProviders(data)
      })
      .finally(() => {
        if (active) setProvidersLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  // Handle OAuth callback delivered via URL hash fragment (#oauth_token=...)
  useEffect(() => {
    const hash = window.location.hash
    if (!hash || !hash.includes('oauth_token=')) return undefined

    const params = new URLSearchParams(hash.replace(/^#/, ''))
    const oauthToken = params.get('oauth_token')
    const target = params.get('redirect') || '/customer/orders'

    // Immediately scrub token from the browser URL bar / history
    window.history.replaceState(null, '', window.location.pathname)

    if (!oauthToken) return undefined

    let active = true
    loginWithToken(oauthToken)
      .then(() => {
        if (active) navigate(target, { replace: true })
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Social sign-in failed. Please try again.')
          setOauthCompleting(false)
        }
      })
    return () => {
      active = false
    }
  }, [loginWithToken, navigate])

  if (oauthCompleting) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] text-[#6B1220]">
        <Loader2 className="h-8 w-8 animate-spin text-[#C5A255]" />
        <p className="mt-3 text-sm font-medium text-neutral-600">
          Completing your social sign-in...
        </p>
      </div>
    )
  }

  if (!loading && isAuthenticated) {
    return <Navigate to={redirectTo} replace />
  }

  const switchMode = (nextMode) => {
    setMode(nextMode)
    setError('')
  }

  const handleSocialLogin = (provider) => {
    setError('')
    if (providersLoaded && !providers[provider]) {
      const label =
        provider === 'google'
          ? 'Google (Gmail)'
          : provider === 'facebook'
            ? 'Facebook'
            : 'Instagram'
      setError(
        `${label} login is not configured yet. Add ${PROVIDER_ENV_HINT[provider]} in Vercel Environment Variables (or server/.env) and redeploy.`
      )
      return
    }
    window.location.href = buildOAuthStartUrl(provider, redirectTo)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')

    if (mode === 'login') {
      if (!identifier.trim() || !password) {
        setError('Please enter your mobile number (or email) and password.')
        return
      }
      setSubmitting(true)
      try {
        await login({ identifier: identifier.trim(), password })
        navigate(redirectTo, { replace: true })
      } catch (err) {
        setError(err.message || 'Unable to sign in.')
      } finally {
        setSubmitting(false)
      }
      return
    }

    const cleanMobile = mobile.replace(/\D/g, '').slice(-10)
    if (fullName.trim().length < 2) {
      setError('Please enter your full name (at least 2 characters).')
      return
    }
    if (!/^[6-9]\d{9}$/.test(cleanMobile)) {
      setError('Please enter a valid 10-digit Indian mobile number.')
      return
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.')
      return
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters long.')
      return
    }

    setSubmitting(true)
    try {
      await register({
        fullName: fullName.trim(),
        mobile: cleanMobile,
        email: email.trim(),
        password,
      })
      navigate('/customer/profile', { replace: true })
    } catch (err) {
      setError(err.message || 'Could not create your account.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-neutral-900">
      <div className="mx-auto flex min-h-screen max-w-6xl flex-col justify-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-[#6B1220] transition-colors hover:text-[#4A0D16]"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to {SITE_CONFIG.businessName}
          </Link>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid overflow-hidden rounded-3xl border border-neutral-200 bg-white shadow-xl lg:grid-cols-12"
        >
          {/* Left Maroon Brand Panel */}
          <div className="relative flex flex-col justify-between bg-gradient-to-br from-[#4A0D16] via-[#6B1220] to-[#3B0A11] p-8 text-white lg:col-span-5 lg:p-10">
            <div>
              <div className="flex items-center gap-3">
                <span className="h-12 w-12 overflow-hidden rounded-full border-2 border-[#C5A255] bg-[#153425] shadow-md">
                  <img
                    src={logoImg}
                    alt={`${SITE_CONFIG.businessName} emblem`}
                    className="h-full w-full scale-[1.22] object-cover"
                  />
                </span>
                <div>
                  <p className="font-serif text-xl font-bold tracking-wide text-white">
                    BISMI MUTTON
                  </p>
                  <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#D8B970]">
                    Customer Account
                  </p>
                </div>
              </div>

              <h1 className="mt-8 font-serif text-3xl font-semibold leading-tight text-white sm:text-4xl">
                Track Orders &amp; Manage Your Fresh Cuts Easily
              </h1>
              <p className="mt-4 text-sm leading-relaxed text-white/80">
                Sign in with Google (Gmail), Facebook, Instagram, or your mobile number to view
                order history, track preparation status, download invoices, and reorder in one click.
              </p>
            </div>

            <div className="mt-10 space-y-3 border-t border-white/15 pt-6 text-xs text-white/80">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 shrink-0 text-[#D8B970]" />
                <span>Private account protected by signed token authentication</span>
              </div>
              <div className="flex items-center gap-2.5">
                <Phone className="h-4 w-4 shrink-0 text-[#D8B970]" />
                <span>Need help? Call {SITE_CONFIG.phoneDisplay}</span>
              </div>
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="p-7 sm:p-10 lg:col-span-7">
            <div className="inline-flex rounded-xl bg-[#F5F5F7] p-1">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`rounded-lg px-5 py-2 text-sm font-semibold transition-all ${
                  mode === 'login'
                    ? 'bg-[#6B1220] text-white shadow-sm'
                    : 'text-neutral-600 hover:text-[#6B1220]'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`rounded-lg px-5 py-2 text-sm font-semibold transition-all ${
                  mode === 'register'
                    ? 'bg-[#6B1220] text-white shadow-sm'
                    : 'text-neutral-600 hover:text-[#6B1220]'
                }`}
              >
                Create Account
              </button>
            </div>

            <h2 className="mt-6 font-serif text-3xl font-semibold text-[#4A0D16]">
              {mode === 'login' ? 'Welcome Back' : 'Create Your Customer Account'}
            </h2>
            <p className="mt-1 text-sm text-neutral-500">
              {mode === 'login'
                ? 'Use your registered mobile/email or continue with a social account.'
                : 'Register once to keep your delivery address and order history handy.'}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs leading-relaxed font-medium text-red-700 sm:text-sm"
              >
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
              {mode === 'register' ? (
                <>
                  <div>
                    <label htmlFor="auth-name" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700">
                      Full Name <span className="text-red-600">*</span>
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                      <input
                        id="auth-name"
                        type="text"
                        autoComplete="name"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="Enter your full name"
                        className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] py-3 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label htmlFor="auth-mobile" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700">
                        Mobile Number <span className="text-red-600">*</span>
                      </label>
                      <div className="relative">
                        <Phone className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                        <input
                          id="auth-mobile"
                          type="tel"
                          inputMode="numeric"
                          autoComplete="tel"
                          value={mobile}
                          onChange={(e) => setMobile(e.target.value)}
                          placeholder="10-digit mobile"
                          className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] py-3 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>

                    <div>
                      <label htmlFor="auth-email" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700">
                        Email <span className="font-normal normal-case text-neutral-400">(optional)</span>
                      </label>
                      <div className="relative">
                        <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                        <input
                          id="auth-email"
                          type="email"
                          autoComplete="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="you@example.com"
                          className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] py-3 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none"
                        />
                      </div>
                    </div>
                  </div>
                </>
              ) : (
                <div>
                  <label htmlFor="auth-identifier" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700">
                    Mobile Number or Email <span className="text-red-600">*</span>
                  </label>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                    <input
                      id="auth-identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="10-digit mobile or email address"
                      className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] py-3 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none"
                    />
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="auth-password" className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-700">
                  Password <span className="text-red-600">*</span>
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-400" />
                  <input
                    id="auth-password"
                    type="password"
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={mode === 'login' ? 'Enter your password' : 'At least 6 characters'}
                    className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] py-3 pl-10 pr-4 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#6B1220] px-6 py-3.5 text-sm font-semibold text-white shadow-md transition-all hover:bg-[#520D18] disabled:opacity-60"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin text-[#D8B970]" />}
                {mode === 'login' ? 'Sign In to Dashboard' : 'Create My Account'}
              </button>
            </form>

            {/* Social Login Divider */}
            <div className="relative my-6 flex items-center">
              <div className="flex-grow border-t border-neutral-200" />
              <span className="mx-3 shrink-0 text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
                Or continue with
              </span>
              <div className="flex-grow border-t border-neutral-200" />
            </div>

            {/* Social Login Buttons */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => handleSocialLogin('google')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-xs font-semibold text-neutral-800 shadow-xs transition-all hover:border-neutral-400 hover:bg-neutral-50"
              >
                <GoogleIcon className="h-4 w-4 shrink-0" />
                <span>Google</span>
              </button>

              <button
                type="button"
                onClick={() => handleSocialLogin('facebook')}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-[#1877F2]/30 bg-[#1877F2] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:bg-[#166FE5]"
              >
                <FacebookIcon className="h-4 w-4 shrink-0 text-white" />
                <span>Facebook</span>
              </button>

              <button
                type="button"
                onClick={() => handleSocialLogin('instagram')}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-all hover:opacity-95"
              >
                <InstagramIcon className="h-4 w-4 shrink-0 text-white" />
                <span>Instagram</span>
              </button>
            </div>

            <p className="mt-6 text-center text-xs text-neutral-500">
              Ordering as a guest? You can still book directly on our{' '}
              <Link to="/booking" className="font-semibold text-[#6B1220] underline">
                Booking Page
              </Link>
              .
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  )
}
