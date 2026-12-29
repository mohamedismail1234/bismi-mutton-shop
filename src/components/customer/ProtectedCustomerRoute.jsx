import { Navigate, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useCustomerAuth } from '../../hooks/useCustomerAuth'

export default function ProtectedCustomerRoute({ children }) {
  const { isAuthenticated, loading } = useCustomerAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#F5F5F7] text-[#6B1220]">
        <Loader2 className="h-8 w-8 animate-spin text-[#C5A255]" />
        <p className="mt-3 text-sm font-medium text-neutral-600">Loading your customer account...</p>
      </div>
    )
  }

  if (!isAuthenticated) {
    return <Navigate to="/customer/login" replace state={{ from: location.pathname }} />
  }

  return children
}
