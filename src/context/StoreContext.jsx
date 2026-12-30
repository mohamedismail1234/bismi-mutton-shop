import { useCallback, useEffect, useMemo, useState } from 'react'
import { PRODUCTS as DEFAULT_PRODUCTS } from '../data/products'
import { GALLERY_ITEMS as DEFAULT_GALLERY } from '../data/gallery'
import { NUTRITION_ITEMS as DEFAULT_NUTRITION } from '../data/nutrition'
import { getSavedBookings, generateBookingRef } from '../services/bookingService'
import { getStoredAdminToken } from '../services/emailService'
import {
  createAdminOrderApi,
  createGalleryItemApi,
  createNutritionItemApi,
  createProductApi,
  deleteAdminOrderApi,
  deleteGalleryItemApi,
  deleteNutritionItemApi,
  deleteProductApi,
  fetchAdminOrdersApi,
  fetchCatalog,
  resetCatalogDefaultsApi,
  updateAdminOrderApi,
  updateGalleryItemApi,
  updateNutritionItemApi,
  updateProductApi,
} from '../services/storeService'
import {
  findImageKeyForAsset,
  normalizeImageForSave,
  resolveCatalogImage,
} from '../utils/resolveImage'
import { StoreContext } from '../hooks/useStore'

function normalizeProduct(item) {
  return {
    available: true,
    ...item,
    image: resolveCatalogImage(item, 'goat-meat'),
  }
}

function normalizeGallery(item) {
  return {
    ...item,
    image: resolveCatalogImage(item, 'shop-interior'),
  }
}

function normalizeNutrition(item) {
  return {
    ...item,
    image: resolveCatalogImage(item, 'goat-meat'),
  }
}

function prepareImagePayload(payload, existingItem, fallbackKey) {
  if (payload.image === undefined) return payload
  const detectedKey = findImageKeyForAsset(payload.image)
  const cleanImage = normalizeImageForSave(payload.image)
  return {
    ...payload,
    image: cleanImage,
    imageKey: payload.imageKey || detectedKey || existingItem?.imageKey || fallbackKey,
  }
}

export function StoreProvider({ children }) {
  const [products, setProducts] = useState(() => DEFAULT_PRODUCTS.map(normalizeProduct))
  const [galleryItems, setGalleryItems] = useState(() => DEFAULT_GALLERY.map(normalizeGallery))
  const [nutritionItems, setNutritionItems] = useState(() =>
    DEFAULT_NUTRITION.map(normalizeNutrition)
  )
  const [orders, setOrders] = useState(() => getSavedBookings())
  const [catalogLoaded, setCatalogLoaded] = useState(false)
  const [dbSynced, setDbSynced] = useState(false)

  const refreshCatalog = useCallback(async () => {
    try {
      const data = await fetchCatalog()
      if (Array.isArray(data.products)) {
        setProducts(data.products.map(normalizeProduct))
      }
      if (Array.isArray(data.galleryItems)) {
        setGalleryItems(data.galleryItems.map(normalizeGallery))
      }
      if (Array.isArray(data.nutritionItems)) {
        setNutritionItems(data.nutritionItems.map(normalizeNutrition))
      }
      setDbSynced(true)
    } catch {
      // Keep bundled defaults if API is temporarily unreachable
      setDbSynced(false)
    } finally {
      setCatalogLoaded(true)
    }
  }, [])

  // Load live catalog from MongoDB on mount
  useEffect(() => {
    let active = true
    fetchCatalog()
      .then((data) => {
        if (!active) return
        if (Array.isArray(data.products)) {
          setProducts(data.products.map(normalizeProduct))
        }
        if (Array.isArray(data.galleryItems)) {
          setGalleryItems(data.galleryItems.map(normalizeGallery))
        }
        if (Array.isArray(data.nutritionItems)) {
          setNutritionItems(data.nutritionItems.map(normalizeNutrition))
        }
        setDbSynced(true)
      })
      .catch(() => {
        if (!active) return
        setDbSynced(false)
      })
      .finally(() => {
        if (active) setCatalogLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  // --- Orders (MongoDB for admins, client cache fallback) ---
  const refreshOrders = useCallback(async () => {
    const token = getStoredAdminToken()
    if (!token) {
      setOrders(getSavedBookings())
      return
    }
    try {
      const serverOrders = await fetchAdminOrdersApi()
      setOrders(serverOrders)
    } catch {
      // Keep current state if request fails transiently
    }
  }, [])

  // --- Products ---
  const addProduct = useCallback(async (product) => {
    const payload = prepareImagePayload(product, null, 'goat-meat')
    const created = await createProductApi(payload)
    const normalized = normalizeProduct(created)
    setProducts((prev) => [normalized, ...prev])
    return normalized
  }, [])

  const updateProduct = useCallback(
    async (id, patch) => {
      const existing = products.find((p) => p.id === id)
      const payload = prepareImagePayload(patch, existing, 'goat-meat')
      const updated = await updateProductApi(id, payload)
      const normalized = normalizeProduct(updated)
      setProducts((prev) => prev.map((p) => (p.id === id ? normalized : p)))
      return normalized
    },
    [products]
  )

  const deleteProduct = useCallback(async (id) => {
    await deleteProductApi(id)
    setProducts((prev) => prev.filter((p) => p.id !== id))
  }, [])

  // --- Gallery ---
  const addGalleryItem = useCallback(async (item) => {
    const payload = prepareImagePayload(item, null, 'shop-interior')
    const created = await createGalleryItemApi(payload)
    const normalized = normalizeGallery(created)
    setGalleryItems((prev) => [normalized, ...prev])
    return normalized
  }, [])

  const updateGalleryItem = useCallback(
    async (id, patch) => {
      const existing = galleryItems.find((g) => g.id === id)
      const payload = prepareImagePayload(patch, existing, 'shop-interior')
      const updated = await updateGalleryItemApi(id, payload)
      const normalized = normalizeGallery(updated)
      setGalleryItems((prev) => prev.map((g) => (g.id === id ? normalized : g)))
      return normalized
    },
    [galleryItems]
  )

  const deleteGalleryItem = useCallback(async (id) => {
    await deleteGalleryItemApi(id)
    setGalleryItems((prev) => prev.filter((g) => g.id !== id))
  }, [])

  // --- Nutrition ---
  const addNutritionItem = useCallback(async (item) => {
    const payload = prepareImagePayload(item, null, 'goat-meat')
    const created = await createNutritionItemApi(payload)
    const normalized = normalizeNutrition(created)
    setNutritionItems((prev) => [normalized, ...prev])
    return normalized
  }, [])

  const updateNutritionItem = useCallback(
    async (id, patch) => {
      const existing = nutritionItems.find((n) => n.id === id)
      const payload = prepareImagePayload(patch, existing, 'goat-meat')
      const updated = await updateNutritionItemApi(id, payload)
      const normalized = normalizeNutrition(updated)
      setNutritionItems((prev) => prev.map((n) => (n.id === id ? normalized : n)))
      return normalized
    },
    [nutritionItems]
  )

  const deleteNutritionItem = useCallback(async (id) => {
    await deleteNutritionItemApi(id)
    setNutritionItems((prev) => prev.filter((n) => n.id !== id))
  }, [])

  // --- Admin Orders ---
  const addOrder = useCallback(async (payload) => {
    const record = await createAdminOrderApi({
      reference: payload.reference || generateBookingRef(),
      ...payload,
    })
    setOrders((prev) => [record, ...prev.filter((o) => o.reference !== record.reference)])
    return record
  }, [])

  const updateOrder = useCallback(async (reference, patch) => {
    const updated = await updateAdminOrderApi(reference, patch)
    setOrders((prev) => prev.map((o) => (o.reference === reference ? updated : o)))
    return updated
  }, [])

  const deleteOrder = useCallback(async (reference) => {
    await deleteAdminOrderApi(reference)
    setOrders((prev) => prev.filter((o) => o.reference !== reference))
  }, [])

  const resetCatalogToDefaults = useCallback(async () => {
    const data = await resetCatalogDefaultsApi()
    setProducts((data.products || []).map(normalizeProduct))
    setGalleryItems((data.galleryItems || []).map(normalizeGallery))
    setNutritionItems((data.nutritionItems || []).map(normalizeNutrition))
  }, [])

  const value = useMemo(
    () => ({
      products,
      featuredProducts: products.filter((p) => p.featuredOnHome),
      galleryItems,
      nutritionItems,
      orders,
      catalogLoaded,
      dbSynced,
      refreshCatalog,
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
      catalogLoaded,
      dbSynced,
      refreshCatalog,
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
