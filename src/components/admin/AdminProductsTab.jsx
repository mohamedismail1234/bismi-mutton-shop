import { useState } from 'react'
import { Plus, Pencil, Trash2, Upload, Check, Eye, EyeOff } from 'lucide-react'
import { useStore } from '../../hooks/useStore'
import { SITE_CONFIG } from '../../data/siteConfig'
import { readImageFileAsDataUrl } from '../../utils/imageUpload'
import AdminModal from './AdminModal'
import defaultGoatImg from '../../assets/images/goat-meat.jpg'

const CATEGORY_OPTIONS = ['Prime Cuts', 'Specialty Cuts', 'Traditional Cuts']

const EMPTY_FORM = {
  name: '',
  tamilName: '',
  category: 'Prime Cuts',
  shortDescription: '',
  unit: 'Kg',
  pricePerUnit: '',
  piecePrice: '',
  tag: 'Fresh Daily',
  image: defaultGoatImg,
  featuredOnHome: true,
  available: true,
}

export default function AdminProductsTab({ onNotify }) {
  const { products, addProduct, updateProduct, deleteProduct } = useStore()
  const [priceDrafts, setPriceDrafts] = useState({})
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [uploadError, setUploadError] = useState('')

  const handleQuickPriceSave = async (product) => {
    const raw = priceDrafts[product.id]
    const num = Number(raw)
    if (Number.isNaN(num) || num <= 0) {
      onNotify('Enter a valid price greater than 0.', 'error')
      return
    }
    const patch = { pricePerUnit: num }
    if (product.priceByUnit) {
      patch.priceByUnit = { ...product.priceByUnit, [product.unit]: num }
    }
    try {
      await updateProduct(product.id, patch)
      setPriceDrafts((prev) => {
        const next = { ...prev }
        delete next[product.id]
        return next
      })
      onNotify(`Updated ${product.name} price to ${SITE_CONFIG.currencySymbol}${num}/${product.unit}.`)
    } catch (err) {
      onNotify(err.message || 'Failed to update price.', 'error')
    }
  }

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setUploadError('')
    setModalOpen(true)
  }

  const openEdit = (product) => {
    setEditingId(product.id)
    setForm({
      name: product.name || '',
      tamilName: product.tamilName || '',
      category: product.category || 'Prime Cuts',
      shortDescription: product.shortDescription || '',
      unit: product.unit || 'Kg',
      pricePerUnit: String(product.pricePerUnit ?? ''),
      piecePrice:
        product.unit === 'Kg' && product.priceByUnit?.Pieces != null
          ? String(product.priceByUnit.Pieces)
          : product.unit === 'Pieces' && product.priceByUnit?.Kg != null
            ? String(product.priceByUnit.Kg)
            : '',
      tag: product.tag || '',
      image: product.image || defaultGoatImg,
      featuredOnHome: product.featuredOnHome !== false,
      available: product.available !== false,
    })
    setUploadError('')
    setModalOpen(true)
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setUploadError('')
    try {
      const dataUrl = await readImageFileAsDataUrl(file)
      setForm((prev) => ({ ...prev, image: dataUrl }))
    } catch (err) {
      setUploadError(err.message)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    const price = Number(form.pricePerUnit)
    if (!form.name.trim() || Number.isNaN(price) || price <= 0) {
      setUploadError('Please enter a valid cut name and price greater than 0.')
      return
    }

    const altUnit = form.unit === 'Kg' ? 'Pieces' : 'Kg'
    const altPriceNum = Number(form.piecePrice)
    const hasAltPrice = form.piecePrice !== '' && !Number.isNaN(altPriceNum) && altPriceNum > 0
    const allowedUnits = hasAltPrice ? [form.unit, altUnit] : [form.unit]
    const priceByUnit = hasAltPrice
      ? { [form.unit]: price, [altUnit]: altPriceNum }
      : { [form.unit]: price }

    const payload = {
      name: form.name.trim(),
      tamilName: form.tamilName.trim(),
      category: form.category,
      shortDescription: form.shortDescription.trim(),
      unit: form.unit,
      pricePerUnit: price,
      allowedUnits,
      priceByUnit,
      tag: form.tag.trim(),
      image: form.image.trim() || defaultGoatImg,
      featuredOnHome: form.featuredOnHome,
      available: form.available,
    }

    try {
      if (editingId) {
        await updateProduct(editingId, payload)
        onNotify(`Saved changes for ${payload.name}.`)
      } else {
        await addProduct(payload)
        onNotify(`Added new cut: ${payload.name}.`)
      }
      setModalOpen(false)
    } catch (err) {
      setUploadError(err.message || 'Could not save meat cut.')
    }
  }

  const handleDelete = async (product) => {
    if (!window.confirm(`Delete "${product.name}" from the storefront and booking list?`)) return
    try {
      await deleteProduct(product.id)
      onNotify(`Deleted ${product.name}.`)
    } catch (err) {
      onNotify(err.message || 'Could not delete meat cut.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-forest-900">
            Meat Prices &amp; Cuts
          </h2>
          <p className="text-sm text-ink-700">
            Edit prices inline or open full editor. Updates reflect immediately on Home and Booking.
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-gold shrink-0 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add New Cut
        </button>
      </div>

      {/* Inline Price Table */}
      <div className="surface-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left text-sm">
            <thead className="bg-forest-900 text-cream-50 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-5 py-3.5 font-semibold">Cut</th>
                <th className="px-4 py-3.5 font-semibold">Category</th>
                <th className="px-4 py-3.5 font-semibold">Quick Price ({SITE_CONFIG.currencySymbol})</th>
                <th className="px-4 py-3.5 font-semibold">Stock</th>
                <th className="px-4 py-3.5 font-semibold">On Home</th>
                <th className="px-5 py-3.5 text-right font-semibold">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cream-200 bg-white">
              {products.map((product) => {
                const draftVal =
                  priceDrafts[product.id] !== undefined
                    ? priceDrafts[product.id]
                    : String(product.pricePerUnit)
                const isDirty =
                  priceDrafts[product.id] !== undefined &&
                  Number(priceDrafts[product.id]) !== Number(product.pricePerUnit)
                const isAvailable = product.available !== false

                return (
                  <tr key={product.id} className="hover:bg-cream-50/70 transition-colors">
                    <td className="px-5 py-3.5">
                      <div className="flex items-center gap-3">
                        <img
                          src={product.image}
                          alt={product.name}
                          className="h-12 w-16 shrink-0 rounded-lg border border-cream-200 object-cover"
                        />
                        <div>
                          <p className="font-semibold text-forest-900">{product.name}</p>
                          <p className="text-xs text-ink-500">
                            {product.tamilName || product.tag || '—'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5 text-xs font-medium text-ink-700">
                      {product.category}
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2">
                        <input
                          type="number"
                          min="1"
                          step="1"
                          aria-label={`Price for ${product.name}`}
                          value={draftVal}
                          onChange={(e) =>
                            setPriceDrafts((prev) => ({ ...prev, [product.id]: e.target.value }))
                          }
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && isDirty) {
                              e.preventDefault()
                              handleQuickPriceSave(product)
                            }
                          }}
                          className="w-24 rounded-lg border border-cream-300 bg-cream-50 px-2.5 py-1.5 text-sm font-bold text-forest-900 focus:border-forest-700 focus:bg-white focus:outline-none"
                        />
                        <span className="text-xs text-ink-500">/ {product.unit}</span>
                        {isDirty && (
                          <button
                            type="button"
                            onClick={() => handleQuickPriceSave(product)}
                            aria-label={`Save price for ${product.name}`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-forest-900 text-gold-400 hover:bg-forest-800"
                          >
                            <Check className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateProduct(product.id, { available: !isAvailable })
                            onNotify(
                              `${product.name} marked ${!isAvailable ? 'In Stock' : 'Out of Stock'}.`
                            )
                          } catch (err) {
                            onNotify(err.message || 'Could not update stock status.', 'error')
                          }
                        }}
                        className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                          isAvailable
                            ? 'bg-forest-50 text-forest-800 border border-forest-600/25 hover:bg-forest-100'
                            : 'bg-red-50 text-red-700 border border-red-200 hover:bg-red-100'
                        }`}
                      >
                        {isAvailable ? 'In Stock' : 'Out of Stock'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            await updateProduct(product.id, {
                              featuredOnHome: !product.featuredOnHome,
                            })
                            onNotify(
                              `${product.name} ${!product.featuredOnHome ? 'shown on' : 'hidden from'} Home.`
                            )
                          } catch (err) {
                            onNotify(err.message || 'Could not update Home visibility.', 'error')
                          }
                        }}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                          product.featuredOnHome
                            ? 'bg-gold-100 text-gold-600'
                            : 'bg-cream-200 text-ink-500'
                        }`}
                      >
                        {product.featuredOnHome ? (
                          <>
                            <Eye className="h-3.5 w-3.5" /> Shown
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" /> Hidden
                          </>
                        )}
                      </button>
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => openEdit(product)}
                          aria-label={`Edit ${product.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-cream-300 bg-white text-forest-900 hover:bg-forest-900 hover:text-cream-50"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          aria-label={`Delete ${product.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-white text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      <AdminModal
        open={modalOpen}
        title={editingId ? 'Edit Meat Cut' : 'Add New Meat Cut'}
        subtitle="Changes are saved to MongoDB and appear live across all customers' devices."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {uploadError && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {uploadError}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">Cut Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Boneless Goat Meat"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Tamil Name (optional)</label>
              <input
                type="text"
                value={form.tamilName}
                onChange={(e) => setForm((p) => ({ ...p, tamilName: e.target.value }))}
                placeholder="ஆட்டு எலும்பில்லா கறி"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Category</label>
              <select
                value={form.category}
                onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))}
                className="field-input"
              >
                {CATEGORY_OPTIONS.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="field-label">Badge Tag</label>
              <input
                type="text"
                value={form.tag}
                onChange={(e) => setForm((p) => ({ ...p, tag: e.target.value }))}
                placeholder="e.g. Fresh Daily"
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Primary Unit</label>
              <select
                value={form.unit}
                onChange={(e) => setForm((p) => ({ ...p, unit: e.target.value }))}
                className="field-input"
              >
                <option value="Kg">Kg</option>
                <option value="Pieces">Pieces</option>
              </select>
            </div>
            <div>
              <label className="field-label">
                Price per {form.unit} ({SITE_CONFIG.currencySymbol}) *
              </label>
              <input
                type="number"
                required
                min="1"
                value={form.pricePerUnit}
                onChange={(e) => setForm((p) => ({ ...p, pricePerUnit: e.target.value }))}
                placeholder="850"
                className="field-input"
              />
            </div>
          </div>

          <div>
            <label className="field-label">
              Optional Alt Price per {form.unit === 'Kg' ? 'Piece' : 'Kg'} (
              {SITE_CONFIG.currencySymbol})
            </label>
            <input
              type="number"
              min="1"
              value={form.piecePrice}
              onChange={(e) => setForm((p) => ({ ...p, piecePrice: e.target.value }))}
              placeholder="Leave blank if only sold by primary unit"
              className="field-input"
            />
          </div>

          <div>
            <label className="field-label">Short Description</label>
            <textarea
              rows={2}
              value={form.shortDescription}
              onChange={(e) => setForm((p) => ({ ...p, shortDescription: e.target.value }))}
              placeholder="Describe how this cut is prepared..."
              className="field-input resize-y"
            />
          </div>

          {/* Image Upload or URL */}
          <div className="rounded-xl border border-cream-200 bg-cream-50 p-4">
            <label className="field-label">Cut Image</label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <img
                src={form.image}
                alt="Preview"
                className="h-20 w-28 shrink-0 rounded-lg border border-cream-300 bg-white object-cover"
              />
              <div className="flex-1 space-y-2">
                <input
                  type="text"
                  value={form.image}
                  onChange={(e) => setForm((p) => ({ ...p, image: e.target.value }))}
                  placeholder="Paste image URL or upload file below"
                  className="field-input !bg-white !py-2 text-xs"
                />
                <label className="btn-outline !px-3.5 !py-1.5 !text-xs cursor-pointer">
                  <Upload className="h-3.5 w-3.5" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    onChange={handleImageUpload}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-1 text-sm">
            <label className="inline-flex items-center gap-2 font-medium text-ink-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.available}
                onChange={(e) => setForm((p) => ({ ...p, available: e.target.checked }))}
                className="h-4 w-4 accent-forest-900"
              />
              In Stock / Available for Booking
            </label>
            <label className="inline-flex items-center gap-2 font-medium text-ink-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featuredOnHome}
                onChange={(e) => setForm((p) => ({ ...p, featuredOnHome: e.target.checked }))}
                className="h-4 w-4 accent-forest-900"
              />
              Display on Home Page
            </label>
          </div>

          <div className="flex justify-end gap-3 border-t border-cream-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Add Cut'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
