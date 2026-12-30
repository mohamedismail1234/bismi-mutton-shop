import { getApiBaseUrl, getStoredAdminToken } from './emailService'

function adminHeaders() {
  const token = getStoredAdminToken()
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  }
}

async function requestJson(path, options = {}) {
  const apiBase = getApiBaseUrl()
  const res = await fetch(`${apiBase}${path}`, options)
  const data = await res.json().catch(() => ({}))
  if (!res.ok || !data.ok) {
    throw new Error(data.error || `Request failed (HTTP ${res.status}).`)
  }
  return data
}

// Public catalog
export async function fetchCatalog() {
  return requestJson('/api/catalog')
}

// Admin Products
export async function createProductApi(payload) {
  const data = await requestJson('/api/admin/products', {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  })
  return data.product
}

export async function updateProductApi(id, patch) {
  const data = await requestJson(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify(patch),
  })
  return data.product
}

export async function deleteProductApi(id) {
  await requestJson(`/api/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: adminHeaders(),
  })
}

// Admin Gallery
export async function createGalleryItemApi(payload) {
  const data = await requestJson('/api/admin/gallery', {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  })
  return data.item
}

export async function updateGalleryItemApi(id, patch) {
  const data = await requestJson(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify(patch),
  })
  return data.item
}

export async function deleteGalleryItemApi(id) {
  await requestJson(`/api/admin/gallery/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: adminHeaders(),
  })
}

// Admin Nutrition
export async function createNutritionItemApi(payload) {
  const data = await requestJson('/api/admin/nutrition', {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  })
  return data.item
}

export async function updateNutritionItemApi(id, patch) {
  const data = await requestJson(`/api/admin/nutrition/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify(patch),
  })
  return data.item
}

export async function deleteNutritionItemApi(id) {
  await requestJson(`/api/admin/nutrition/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: adminHeaders(),
  })
}

// Admin Reset Catalog
export async function resetCatalogDefaultsApi() {
  return requestJson('/api/admin/catalog/reset', {
    method: 'POST',
    headers: adminHeaders(),
  })
}

// Admin Orders
export async function fetchAdminOrdersApi() {
  const data = await requestJson('/api/admin/orders', {
    headers: adminHeaders(),
  })
  return data.orders || []
}

export async function createAdminOrderApi(payload) {
  const data = await requestJson('/api/admin/orders', {
    method: 'POST',
    headers: adminHeaders(),
    body: JSON.stringify(payload),
  })
  return data.order
}

export async function updateAdminOrderApi(orderId, patch) {
  const data = await requestJson(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'PUT',
    headers: adminHeaders(),
    body: JSON.stringify(patch),
  })
  return data.order
}

export async function deleteAdminOrderApi(orderId) {
  await requestJson(`/api/admin/orders/${encodeURIComponent(orderId)}`, {
    method: 'DELETE',
    headers: adminHeaders(),
  })
}
