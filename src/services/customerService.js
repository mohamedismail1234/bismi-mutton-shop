import { apiClient, extractApiError } from './apiClient'

export const CUSTOMER_ORDER_STAGES = [
  'Order Placed',
  'Order Confirmed',
  'Preparing Your Order',
  'Ready for Delivery',
  'Out for Delivery',
  'Delivered',
]

export const SUPPORT_CATEGORIES = [
  'Order Issue',
  'Payment Issue',
  'Delivery Issue',
  'Quality Concern',
  'Cancellation & Refund',
  'General Inquiry',
]

export async function registerCustomer(payload) {
  try {
    const { data } = await apiClient.post('/api/customer/auth/register', payload)
    if (!data?.ok) throw new Error(data?.error || 'Registration failed.')
    return data
  } catch (err) {
    throw new Error(extractApiError(err, 'Could not create your account.'))
  }
}

export async function loginCustomer(payload) {
  try {
    const { data } = await apiClient.post('/api/customer/auth/login', payload)
    if (!data?.ok) throw new Error(data?.error || 'Sign in failed.')
    return data
  } catch (err) {
    throw new Error(extractApiError(err, 'Invalid mobile/email or password.'))
  }
}

export async function fetchCustomerProfile() {
  try {
    const { data } = await apiClient.get('/api/customer/profile')
    if (!data?.ok) throw new Error(data?.error || 'Could not load profile.')
    return data.profile
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load profile.'))
  }
}

export async function updateCustomerProfile(payload) {
  try {
    const { data } = await apiClient.put('/api/customer/profile', payload)
    if (!data?.ok) throw new Error(data?.error || 'Could not save profile.')
    return data.profile
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to update profile.'))
  }
}

export async function fetchCustomerOrders({ status = 'all', search = '' } = {}) {
  try {
    const params = {}
    if (status && status !== 'all') params.status = status
    if (search && search.trim()) params.search = search.trim()
    const { data } = await apiClient.get('/api/customer/orders', { params })
    if (!data?.ok) throw new Error(data?.error || 'Could not load orders.')
    return { orders: data.orders || [], totalCount: Number(data.totalCount || 0) }
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load orders.'))
  }
}

export async function fetchCustomerOrderDetail(orderId) {
  try {
    const { data } = await apiClient.get(`/api/customer/orders/${encodeURIComponent(orderId)}`)
    if (!data?.ok) throw new Error(data?.error || 'Order not found.')
    return data.order
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load order details.'))
  }
}

export async function createCustomerOrder(payload) {
  try {
    const { data } = await apiClient.post('/api/customer/orders', payload)
    if (!data?.ok) throw new Error(data?.error || 'Could not save order.')
    return data.order
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to save order to your account.'))
  }
}

export async function cancelCustomerOrder(orderId, reason = '') {
  try {
    const { data } = await apiClient.put(
      `/api/customer/orders/${encodeURIComponent(orderId)}/cancel`,
      { reason }
    )
    if (!data?.ok) throw new Error(data?.error || 'Could not cancel order.')
    return data.order
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to cancel order.'))
  }
}

export async function fetchCustomerSupportTickets() {
  try {
    const { data } = await apiClient.get('/api/customer/support')
    if (!data?.ok) throw new Error(data?.error || 'Could not load support tickets.')
    return data.tickets || []
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to load support history.'))
  }
}

export async function submitCustomerSupportTicket(payload) {
  try {
    const { data } = await apiClient.post('/api/customer/support', payload)
    if (!data?.ok) throw new Error(data?.error || 'Could not submit support request.')
    return data.ticket
  } catch (err) {
    throw new Error(extractApiError(err, 'Failed to submit support request.'))
  }
}
