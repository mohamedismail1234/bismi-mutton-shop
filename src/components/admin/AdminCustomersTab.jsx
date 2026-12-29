import { useCallback, useEffect, useState } from 'react'
import {
  Clock,
  Download,
  Eye,
  History,
  Loader2,
  Mail,
  MapPin,
  Phone,
  RefreshCw,
  Search,
  ShieldAlert,
  User,
  Users,
} from 'lucide-react'
import AdminModal from './AdminModal'
import { getStoredAdminToken } from '../../services/emailService'
import { fetchAdminCustomers, fetchAdminLoginLogs } from '../../services/customerService'
import {
  FacebookIcon,
  GoogleIcon,
  InstagramIcon,
  ProviderBadge,
} from '../customer/SocialProviderIcons'

const PROVIDER_FILTERS = [
  { id: 'all', label: 'All Providers' },
  { id: 'google', label: 'Google / Gmail' },
  { id: 'facebook', label: 'Facebook' },
  { id: 'instagram', label: 'Instagram' },
  { id: 'local', label: 'Mobile / Email' },
]

function formatDateTime(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return iso
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

function escapeCsvCell(value) {
  const s = String(value ?? '').replace(/"/g, '""')
  return `"${s}"`
}

export default function AdminCustomersTab({ onNotify }) {
  const adminToken = getStoredAdminToken()

  const [view, setView] = useState('customers') // 'customers' | 'logs'
  const [provider, setProvider] = useState('all')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [refreshTick, setRefreshTick] = useState(0)

  const [loading, setLoading] = useState(Boolean(adminToken))
  const [error, setError] = useState('')
  const [customers, setCustomers] = useState([])
  const [summary, setSummary] = useState({ total: 0, google: 0, facebook: 0, instagram: 0, local: 0 })
  const [oauthProviders, setOauthProviders] = useState({
    google: false,
    facebook: false,
    instagram: false,
  })
  const [logs, setLogs] = useState([])

  const [selectedCustomer, setSelectedCustomer] = useState(null)
  const [customerLogs, setCustomerLogs] = useState([])
  const [customerLogsLoading, setCustomerLogsLoading] = useState(false)

  useEffect(() => {
    const t = window.setTimeout(() => setDebouncedSearch(search.trim()), 250)
    return () => window.clearTimeout(t)
  }, [search])

  const handleRefresh = useCallback(() => {
    setLoading(true)
    setError('')
    setRefreshTick((n) => n + 1)
  }, [])

  useEffect(() => {
    if (!adminToken) return undefined
    let active = true

    Promise.all([
      fetchAdminCustomers({ token: adminToken, provider, search: debouncedSearch }),
      fetchAdminLoginLogs({ token: adminToken, provider, search: debouncedSearch }),
    ])
      .then(([custRes, logRows]) => {
        if (!active) return
        setCustomers(custRes.customers)
        setSummary(custRes.summary)
        setOauthProviders(custRes.oauthProviders)
        setLogs(logRows)
        setError('')
      })
      .catch((err) => {
        if (!active) return
        setError(err.message || 'Could not load customer login records.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [adminToken, provider, debouncedSearch, refreshTick])

  const openCustomerDetail = async (customer) => {
    setSelectedCustomer(customer)
    setCustomerLogs([])
    setCustomerLogsLoading(true)
    try {
      const rows = await fetchAdminLoginLogs({
        token: adminToken,
        customerId: customer.customerId,
        limit: 50,
      })
      setCustomerLogs(rows)
    } catch {
      setCustomerLogs([])
    } finally {
      setCustomerLogsLoading(false)
    }
  }

  const handleExportCsv = () => {
    const rows =
      view === 'customers'
        ? [
            ['Customer ID', 'Full Name', 'Email', 'Mobile', 'Username', 'Primary Provider', 'Last Provider', 'Logins', 'Last Login', 'City', 'Joined'],
            ...customers.map((c) => [
              c.customerId,
              c.fullName,
              c.email,
              c.mobile,
              c.socialUsername ? `@${c.socialUsername}` : '',
              c.authProvider,
              c.lastLoginProvider,
              c.loginCount,
              formatDateTime(c.lastLoginAt),
              c.city,
              formatDateTime(c.createdAt),
            ]),
          ]
        : [
            ['Log ID', 'Customer ID', 'Full Name', 'Provider', 'Email', 'Mobile', 'Username', 'IP Address', 'Login Time'],
            ...logs.map((l) => [
              l.logId,
              l.customerId,
              l.fullName,
              l.provider,
              l.email,
              l.mobile,
              l.socialUsername ? `@${l.socialUsername}` : '',
              l.ipAddress,
              formatDateTime(l.loginAt),
            ]),
          ]

    const csv = rows.map((row) => row.map(escapeCsvCell).join(',')).join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = view === 'customers' ? 'bismi-customers.csv' : 'bismi-login-history.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
    onNotify?.(`Exported ${view === 'customers' ? 'customers' : 'login history'} CSV.`)
  }

  if (!adminToken) {
    return (
      <div className="surface-card p-8 text-center">
        <span className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-700">
          <ShieldAlert className="h-6 w-6" />
        </span>
        <h2 className="mt-4 font-serif text-2xl font-semibold text-forest-900">
          Server Admin Sign-In Required
        </h2>
        <p className="mx-auto mt-2 max-w-md text-xs leading-relaxed text-ink-600">
          Customer accounts and Google / Facebook / Instagram login records are stored in your
          database on the server. Please sign out and sign in again with your backend{' '}
          <code>ADMIN_USERNAME</code> and <code>ADMIN_PASSWORD</code> to view live records.
        </p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header Row */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-forest-900">
            Customer Logins
          </h2>
          <p className="mt-0.5 text-xs text-ink-500">
            View customers registered via Google (Gmail), Facebook, Instagram, or Mobile / Email.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleRefresh}
            className="btn-outline !px-4 !py-2 !text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Refresh
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="btn-primary !px-4 !py-2 !text-xs"
          >
            <Download className="h-3.5 w-3.5 text-gold-400" />
            Export CSV
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-500">
            <span>Total</span>
            <Users className="h-4 w-4 text-forest-800" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-forest-900">{summary.total}</p>
        </div>
        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-500">
            <span>Google</span>
            <GoogleIcon className="h-4 w-4" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-blue-700">{summary.google}</p>
        </div>
        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-500">
            <span>Facebook</span>
            <FacebookIcon className="h-4 w-4 text-[#1877F2]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-indigo-700">{summary.facebook}</p>
        </div>
        <div className="surface-card p-4">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-500">
            <span>Instagram</span>
            <InstagramIcon className="h-4 w-4 text-[#E1306C]" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-pink-700">{summary.instagram}</p>
        </div>
        <div className="surface-card p-4 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-ink-500">
            <span>Local</span>
            <User className="h-4 w-4 text-gold-600" />
          </div>
          <p className="mt-2 font-serif text-3xl font-bold text-forest-900">{summary.local}</p>
        </div>
      </div>

      {/* OAuth Provider Configuration Status */}
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-cream-300 bg-cream-50 px-4 py-3 text-xs">
        <span className="font-bold text-forest-900 mr-1">OAuth Status:</span>
        {[
          { key: 'google', label: 'Google' },
          { key: 'facebook', label: 'Facebook' },
          { key: 'instagram', label: 'Instagram' },
        ].map((p) => {
          const active = oauthProviders[p.key]
          return (
            <span
              key={p.key}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-semibold ${
                active
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-amber-200 bg-amber-50 text-amber-800'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${active ? 'bg-emerald-500' : 'bg-amber-500'}`}
              />
              {p.label}: {active ? 'Connected' : 'Needs Keys'}
            </span>
          )
        })}
      </div>

      {/* View Toggle + Filters + Search */}
      <div className="surface-card p-4 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex w-fit rounded-xl bg-cream-100 p-1">
            <button
              type="button"
              onClick={() => setView('customers')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                view === 'customers'
                  ? 'bg-forest-900 text-cream-50 shadow-sm'
                  : 'text-ink-700 hover:text-forest-900'
              }`}
            >
              <Users className="h-3.5 w-3.5" />
              Customers ({customers.length})
            </button>
            <button
              type="button"
              onClick={() => setView('logs')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-all ${
                view === 'logs'
                  ? 'bg-forest-900 text-cream-50 shadow-sm'
                  : 'text-ink-700 hover:text-forest-900'
              }`}
            >
              <History className="h-3.5 w-3.5" />
              Login History ({logs.length})
            </button>
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, mobile, @handle..."
              className="field-input !py-2 !pl-10 !text-xs"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {PROVIDER_FILTERS.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setProvider(f.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                provider === f.id
                  ? 'bg-gold-500 text-forest-950'
                  : 'bg-cream-100 text-ink-700 hover:bg-cream-200'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      {/* Table Content */}
      {loading ? (
        <div className="surface-card flex items-center justify-center gap-2 py-16 text-sm text-ink-500">
          <Loader2 className="h-5 w-5 animate-spin text-gold-600" />
          Loading customer login data...
        </div>
      ) : view === 'customers' ? (
        <div className="surface-card overflow-hidden">
          {customers.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-ink-500">
              No customers match your current filter yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-cream-50 text-[11px] uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Provider</th>
                    <th className="px-4 py-3 font-semibold">Email / Mobile / Handle</th>
                    <th className="px-4 py-3 font-semibold text-center">Logins</th>
                    <th className="px-4 py-3 font-semibold">Last Login</th>
                    <th className="px-5 py-3 font-semibold text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {customers.map((c) => (
                    <tr
                      key={c.customerId}
                      onClick={() => openCustomerDetail(c)}
                      className="cursor-pointer transition-colors hover:bg-cream-50/90"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          {c.profilePicture ? (
                            <img
                              src={c.profilePicture}
                              alt={c.fullName}
                              className="h-9 w-9 rounded-full border border-cream-300 object-cover"
                            />
                          ) : (
                            <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-forest-900 text-xs font-bold text-gold-400">
                              {(c.fullName || 'C').slice(0, 1).toUpperCase()}
                            </span>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-ink-900">{c.fullName}</p>
                            <p className="font-mono text-[11px] text-ink-500">{c.customerId}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {(c.linkedProviders?.length ? c.linkedProviders : [c.authProvider || 'local']).map(
                            (p) => (
                              <ProviderBadge key={p} provider={p} />
                            )
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-700 space-y-0.5">
                        {c.email && <p>{c.email}</p>}
                        {c.mobile && <p className="font-mono">{c.mobile}</p>}
                        {c.socialUsername && <p className="text-pink-700">@{c.socialUsername}</p>}
                        {!c.email && !c.mobile && !c.socialUsername && (
                          <span className="text-ink-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3.5 text-center font-semibold text-forest-900">
                        {c.loginCount || 1}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-ink-600">
                        {formatDateTime(c.lastLoginAt)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            openCustomerDetail(c)
                          }}
                          className="inline-flex items-center gap-1 rounded-lg border border-cream-300 bg-white px-3 py-1.5 text-xs font-semibold text-forest-900 hover:bg-forest-900 hover:text-cream-50"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          View
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="surface-card overflow-hidden">
          {logs.length === 0 ? (
            <div className="px-6 py-14 text-center text-sm text-ink-500">
              No login events recorded yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead className="bg-cream-50 text-[11px] uppercase tracking-wider text-ink-500">
                  <tr>
                    <th className="px-5 py-3 font-semibold">Time</th>
                    <th className="px-4 py-3 font-semibold">Customer</th>
                    <th className="px-4 py-3 font-semibold">Provider</th>
                    <th className="px-4 py-3 font-semibold">Contact / Handle</th>
                    <th className="px-5 py-3 font-semibold">IP Address</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-cream-200">
                  {logs.map((log) => (
                    <tr key={log.logId} className="hover:bg-cream-50/70">
                      <td className="px-5 py-3 text-xs text-ink-600 whitespace-nowrap">
                        {formatDateTime(log.loginAt)}
                      </td>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-ink-900 text-xs">{log.fullName || '—'}</p>
                        <p className="font-mono text-[10px] text-ink-500">{log.customerId}</p>
                      </td>
                      <td className="px-4 py-3">
                        <ProviderBadge provider={log.provider} />
                      </td>
                      <td className="px-4 py-3 text-xs text-ink-700">
                        {log.email || log.mobile || (log.socialUsername ? `@${log.socialUsername}` : '—')}
                      </td>
                      <td className="px-5 py-3 font-mono text-[11px] text-ink-500">
                        {log.ipAddress || '—'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Customer Detail + Individual Login History Modal */}
      <AdminModal
        open={Boolean(selectedCustomer)}
        onClose={() => setSelectedCustomer(null)}
        title={selectedCustomer?.fullName || 'Customer Details'}
        subtitle={selectedCustomer ? `Customer ID: ${selectedCustomer.customerId}` : ''}
        maxWidth="max-w-2xl"
      >
        {selectedCustomer && (
          <div className="space-y-5">
            <div className="flex flex-col gap-4 rounded-2xl border border-cream-200 bg-cream-50 p-4 sm:flex-row sm:items-center">
              {selectedCustomer.profilePicture ? (
                <img
                  src={selectedCustomer.profilePicture}
                  alt={selectedCustomer.fullName}
                  className="h-16 w-16 rounded-full border-2 border-gold-500 object-cover"
                />
              ) : (
                <span className="inline-flex h-16 w-16 items-center justify-center rounded-full bg-forest-900 font-serif text-2xl font-bold text-gold-400">
                  {(selectedCustomer.fullName || 'C').slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="flex-1 space-y-1.5">
                <div className="flex flex-wrap gap-1.5">
                  {(selectedCustomer.linkedProviders?.length
                    ? selectedCustomer.linkedProviders
                    : [selectedCustomer.authProvider || 'local']
                  ).map((p) => (
                    <ProviderBadge key={p} provider={p} />
                  ))}
                </div>
                <p className="text-xs text-ink-600">
                  Joined: <strong>{formatDateTime(selectedCustomer.createdAt)}</strong> &bull; Total
                  Logins: <strong>{selectedCustomer.loginCount || 1}</strong>
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2">
              <div className="rounded-xl border border-cream-200 bg-white p-3.5">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-ink-400">
                  <Mail className="h-3.5 w-3.5" /> Email
                </p>
                <p className="mt-1 font-medium text-ink-900">{selectedCustomer.email || 'Not provided'}</p>
              </div>
              <div className="rounded-xl border border-cream-200 bg-white p-3.5">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-ink-400">
                  <Phone className="h-3.5 w-3.5" /> Mobile
                </p>
                <p className="mt-1 font-mono font-medium text-ink-900">
                  {selectedCustomer.mobile || 'Not provided'}
                </p>
              </div>
              <div className="rounded-xl border border-cream-200 bg-white p-3.5 sm:col-span-2">
                <p className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-ink-400">
                  <MapPin className="h-3.5 w-3.5" /> Delivery Address
                </p>
                <p className="mt-1 text-ink-800">
                  {[
                    selectedCustomer.deliveryAddress,
                    selectedCustomer.city,
                    selectedCustomer.district,
                    selectedCustomer.state,
                    selectedCustomer.pincode,
                  ]
                    .filter(Boolean)
                    .join(', ') || 'Not provided'}
                </p>
              </div>
            </div>

            <div>
              <h4 className="flex items-center gap-1.5 font-serif text-xl font-semibold text-forest-900">
                <Clock className="h-4 w-4 text-gold-600" />
                Login History
              </h4>
              {customerLogsLoading ? (
                <div className="mt-3 flex items-center gap-2 text-xs text-ink-500">
                  <Loader2 className="h-4 w-4 animate-spin text-gold-600" />
                  Loading logins...
                </div>
              ) : customerLogs.length === 0 ? (
                <p className="mt-2 text-xs text-ink-500">No login events recorded for this account.</p>
              ) : (
                <div className="mt-2 max-h-56 overflow-y-auto divide-y divide-cream-200 rounded-xl border border-cream-200 bg-white">
                  {customerLogs.map((entry) => (
                    <div key={entry.logId} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        <ProviderBadge provider={entry.provider} />
                        <span className="text-ink-700">{formatDateTime(entry.loginAt)}</span>
                      </div>
                      <span className="font-mono text-[10px] text-ink-400">
                        {entry.ipAddress || '—'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </AdminModal>
    </div>
  )
}
