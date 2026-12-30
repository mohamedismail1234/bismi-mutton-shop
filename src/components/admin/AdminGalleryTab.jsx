import { useMemo, useState } from 'react'
import { Plus, Pencil, Trash2, Upload } from 'lucide-react'
import { useStore } from '../../hooks/useStore'
import { GALLERY_CATEGORIES } from '../../data/gallery'
import { readImageFileAsDataUrl } from '../../utils/imageUpload'
import AdminModal from './AdminModal'
import defaultShopImg from '../../assets/images/shop-interior.jpg'

const ASSIGNABLE_CATEGORIES = GALLERY_CATEGORIES.filter((c) => c !== 'All')

const EMPTY_FORM = {
  title: '',
  category: ASSIGNABLE_CATEGORIES[0],
  caption: '',
  image: defaultShopImg,
}

export default function AdminGalleryTab({ onNotify }) {
  const { galleryItems, addGalleryItem, updateGalleryItem, deleteGalleryItem } = useStore()
  const [filterCat, setFilterCat] = useState('All')
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  const visibleItems = useMemo(() => {
    if (filterCat === 'All') return galleryItems
    return galleryItems.filter((item) => item.category === filterCat)
  }, [galleryItems, filterCat])

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditingId(item.id)
    setForm({
      title: item.title || '',
      category: item.category || ASSIGNABLE_CATEGORIES[0],
      caption: item.caption || '',
      image: item.image || defaultShopImg,
    })
    setError('')
    setModalOpen(true)
  }

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0]
    if (!file) return
    setError('')
    try {
      const dataUrl = await readImageFileAsDataUrl(file)
      setForm((prev) => ({ ...prev, image: dataUrl }))
    } catch (err) {
      setError(err.message)
    }
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!form.title.trim()) {
      setError('Please enter a title for the gallery post.')
      return
    }
    if (!form.image.trim()) {
      setError('Please upload a photo or provide an image URL.')
      return
    }
    const payload = {
      title: form.title.trim(),
      category: form.category,
      caption: form.caption.trim(),
      image: form.image.trim(),
    }
    try {
      if (editingId) {
        await updateGalleryItem(editingId, payload)
        onNotify(`Updated gallery post "${payload.title}".`)
      } else {
        await addGalleryItem(payload)
        onNotify(`Added "${payload.title}" to Gallery.`)
      }
      setModalOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save gallery post.')
    }
  }

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete "${item.title}" from the Gallery?`)) return
    try {
      await deleteGalleryItem(item.id)
      onNotify(`Removed "${item.title}" from Gallery.`)
    } catch (err) {
      onNotify(err.message || 'Could not delete gallery post.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-forest-900">Gallery Posts</h2>
          <p className="text-sm text-ink-700">
            Upload shop photos, organize by category, and edit captions shown on the Gallery page.
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-gold shrink-0 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add Gallery Photo
        </button>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-2">
        {GALLERY_CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setFilterCat(cat)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              filterCat === cat
                ? 'bg-forest-900 text-cream-50'
                : 'border border-cream-300 bg-white text-ink-700 hover:border-forest-700'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Grid */}
      {visibleItems.length === 0 ? (
        <div className="surface-card p-10 text-center text-sm text-ink-500">
          No gallery posts in this category yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {visibleItems.map((item) => (
            <article key={item.id} className="surface-card flex flex-col overflow-hidden">
              <div className="relative aspect-[4/3] bg-cream-200 overflow-hidden">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover"
                />
                <span className="absolute left-3 top-3 rounded-full bg-forest-950/85 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-gold-400">
                  {item.category}
                </span>
              </div>
              <div className="flex flex-1 flex-col p-4">
                <h3 className="font-serif text-xl font-semibold text-forest-900">{item.title}</h3>
                <p className="mt-1 flex-1 text-xs leading-relaxed text-ink-700 line-clamp-2">
                  {item.caption}
                </p>
                <div className="mt-4 flex items-center justify-end gap-2 border-t border-cream-200 pt-3">
                  <button
                    type="button"
                    onClick={() => openEdit(item)}
                    className="btn-outline !px-3 !py-1.5 !text-xs"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(item)}
                    aria-label={`Delete ${item.title}`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 bg-white text-red-600 hover:bg-red-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      {/* Modal */}
      <AdminModal
        open={modalOpen}
        title={editingId ? 'Edit Gallery Post' : 'Add Gallery Post'}
        subtitle="Upload an image from your device or paste a direct image URL."
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          <div>
            <label className="field-label">Photo Title *</label>
            <input
              type="text"
              required
              value={form.title}
              onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
              placeholder="e.g. Fresh Sunday Morning Display"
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
              {ASSIGNABLE_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="field-label">Caption</label>
            <textarea
              rows={3}
              value={form.caption}
              onChange={(e) => setForm((p) => ({ ...p, caption: e.target.value }))}
              placeholder="Short description displayed in Gallery and Lightbox..."
              className="field-input resize-y"
            />
          </div>

          <div className="rounded-xl border border-cream-200 bg-cream-50 p-4">
            <label className="field-label">Photograph</label>
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
              <img
                src={form.image}
                alt="Preview"
                className="h-24 w-32 shrink-0 rounded-lg border border-cream-300 bg-white object-cover"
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

          <div className="flex justify-end gap-3 border-t border-cream-200 pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className="btn-outline">
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              {editingId ? 'Save Changes' : 'Publish Photo'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
