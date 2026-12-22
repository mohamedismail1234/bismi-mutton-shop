import { useCallback, useEffect, useMemo, useState } from 'react'
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/products'
import { GALLERY_ITEMS as DEFAULT_GALLERY } from '../data/gallery'
import { NUTRITION_ITEMS as DEFAULT_NUTRITION } from '../data/nutrition'
import { BOOKING_STORAGE_KEY, getSavedBookings, generateBookingRef } from '../services/bookingService'
import { StoreContext } from '../hooks/useStore'

const STORAGE_KEYS = {
  products: 'bismi_products_v1',
  gallery: 'bismi_gallery_v1',
  nutrition: 'bismi_nutrition_v1',
  orders: BOOKING_STORAGE_KEY,
}

function readStored(key, fallback) {
  try {
    const raw = localStorage.getItem(key)
    if (!raw) return fallback
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed : fallback
  } catch {
    return fallback
  }
}

function writeStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}

function normalizeProducts(list) {
  return list.map((item) => ({
    available: true,
    ...item,
  }))
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(() =>
    normalizeProducts(readStored(STORAGE_KEYS.products, DEFAULT_PRODUCTS))
  )
  const [galleryItems, setGalleryItems] = useState(() =>
    readStored(STORAGE_KEYS.gallery, DEFAULT_GALLERY)
  )
  const [nutritionItems, setNutritionItems] = useState(() =>
    readStored(STORAGE_KEYS.nutrition, DEFAULT_NUTRITION)
  )
  const [orders, setOrders] = useState(() => getSavedBookings())

  // Cross-tab sync: changes in /admin instantly update open storefront tabs
  useEffect(() => {
    const onStorage = (event) => {
      if (!event.key || event.key === STORAGE_KEYS.products) {
        setProducts(normalizeProducts(readStored(STORAGE_KEYS.products, DEFAULT_PRODUCTS)))
      }
      if (!event.key || event.key === STORAGE_KEYS.gallery) {
        setGalleryItems(readStored(STORAGE_KEYS.gallery, DEFAULT_GALLERY))
      }
      if (!event.key || event.key === STORAGE_KEYS.nutrition) {
        setNutritionItems(readStored(STORAGE_KEYS.nutrition, DEFAULT_NUTRITION))
      }
      if (!event.key || event.key === STORAGE_KEYS.orders) {
        setOrders(getSavedBookings())
      }
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  // --- Products ---
  const saveProducts = useCallback((next) => {
    setProducts(next)
    return writeStored(STORAGE_KEYS.products, next)
  }, [])

  const updateProduct = useCallback(
    (id, patch) => {
      const next = products.map((p) => (p.id === id ? { ...p, ...patch } : p))
      return saveProducts(next)
    },
    [products, saveProducts]
  )

  const addProduct = useCallback(
    (product) => {
      const slug = product.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      const id = `${slug || 'cut'}-${Date.now().toString().slice(-4)}`
      const newProduct = {
        id,
        available: true,
        featuredOnHome: true,
        allowedUnits: product.allowedUnits?.length ? product.allowedUnits : [product.unit || 'Kg'],
        minQty: (product.unit || 'Kg') === 'Kg' ? 0.5 : 1,
        step: (product.unit || 'Kg') === 'Kg' ? 0.5 : 1,
        ...product,
      }
      return saveProducts([newProduct, ...products])
    },
    [products, saveProducts]
  )

  const deleteProduct = useCallback(
    (id) => saveProducts(products.filter((p) => p.id !== id)),
    [products, saveProducts]
  )

  // --- Gallery ---
  const saveGallery = useCallback((next) => {
    setGalleryItems(next)
    return writeStored(STORAGE_KEYS.gallery, next)
  }, [])

  const addGalleryItem = useCallback(
    (item) => {
      const newItem = {
        id: `gal-${Date.now()}`,
        ...item,
      }
      return saveGallery([newItem, ...galleryItems])
    },
    [galleryItems, saveGallery]
  )

  const updateGalleryItem = useCallback(
    (id, patch) => {
      const next = galleryItems.map((g) => (g.id === id ? { ...g, ...patch } : g))
      return saveGallery(next)
    },
    [galleryItems, saveGallery]
  )

  const deleteGalleryItem = useCallback(
    (id) => saveGallery(galleryItems.filter((g) => g.id !== id)),
    [galleryItems, saveGallery]
  )

  // --- Nutrition ---
  const saveNutrition = useCallback((next) => {
    setNutritionItems(next)
    return writeStored(STORAGE_KEYS.nutrition, next)
  }, [])

  const addNutritionItem = useCallback(
    (item) => {
      const slug = item.name
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')
      const newItem = {
        id: `${slug || 'nutrition'}-${Date.now().toString().slice(-4)}`,
        ...item,
      }
      return saveNutrition([newItem, ...nutritionItems])
    },
    [nutritionItems, saveNutrition]
  )

  const updateNutritionItem = useCallback(
    (id, patch) => {
      const next = nutritionItems.map((n) => (n.id === id ? { ...n, ...patch } : n))
      return saveNutrition(next)
    },
    [nutritionItems, saveNutrition]
  )

  const deleteNutritionItem = useCallback(
    (id) => saveNutrition(nutritionItems.filter((n) => n.id !== id)),
    [nutritionItems, saveNutrition]
  )

  // --- Orders ---
  const refreshOrders = useCallback(() => {
    setOrders(getSavedBookings())
  }, [])

  const saveOrders = useCallback((next) => {
    setOrders(next)
    return writeStored(STORAGE_KEYS.orders, next)
  }, [])

  const addOrder = useCallback(
    (payload) => {
      const record = {
        reference: payload.reference || generateBookingRef(),
        createdAt: new Date().toISOString(),
        status: payload.status || 'Pending Shop Confirmation',
        ...payload,
      }
      const next = [record, ...orders].slice(0, 100)
      saveOrders(next)
      return record
    },
    [orders, saveOrders]
  )

  const updateOrder = useCallback(
    (reference, patch) => {
      const next = orders.map((o) =>
        o.reference === reference ? { ...o, ...patch, updatedAt: new Date().toISOString() } : o
      )
      return saveOrders(next)
    },
    [orders, saveOrders]
  )

  const deleteOrder = useCallback(
    (reference) => saveOrders(orders.filter((o) => o.reference !== reference)),
    [orders, saveOrders]
  )

  const resetCatalogToDefaults = useCallback(() => {
    try {
      localStorage.removeItem(STORAGE_KEYS.products)
      localStorage.removeItem(STORAGE_KEYS.gallery)
      localStorage.removeItem(STORAGE_KEYS.nutrition)
    } catch {
      // Ignore storage error
    }
    setProducts(normalizeProducts(DEFAULT_PRODUCTS))
    setGalleryItems(DEFAULT_GALLERY)
    setNutritionItems(DEFAULT_NUTRITION)
  }, [])

  const value = useMemo(
    () => ({
      products,
      featuredProducts: products.filter((p) => p.featuredOnHome),
      galleryItems,
      nutritionItems,
      orders,
      addProduct,
      updateProduct,
      deleteProduct,
      addGalleryItem,
      updateGalleryItem,
      deleteGalleryItem,
      addNutritionItem,
      updateNutritionItem,
      deleteNutritionItem,
      refreshOrders,
      addOrder,
      updateOrder,
      deleteOrder,
      resetCatalogToDefaults,
    }),
    [
      products,
      galleryItems,
      nutritionItems,
      orders,
      addProduct,
      updateProduct,
      deleteProduct,
      addGalleryItem,
      updateGalleryItem,
      deleteGalleryItem,
      addNutritionItem,
      updateNutritionItem,
      deleteNutritionItem,
      refreshOrders,
      addOrder,
      updateOrder,
      deleteOrder,
      resetCatalogToDefaults,
    ]
  )

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
