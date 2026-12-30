import { useState } from 'react'
import { Plus, Pencil, Trash2, Upload } from 'lucide-react'
import { useStore } from '../../hooks/useStore'
import { readImageFileAsDataUrl } from '../../utils/imageUpload'
import AdminModal from './AdminModal'
import defaultGoatImg from '../../assets/images/goat-meat.jpg'

const CATEGORY_OPTIONS = ['Muscle Cut', 'Organ Cut', 'Bone-In Cut', 'Traditional Cut']

const EMPTY_FORM = {
  name: '',
  category: 'Muscle Cut',
  servingBasis: 'Per 100g, raw edible portion',
  dataQuality: 'Approximate reference estimate',
  overview: '',
  calories: '',
  protein: '',
  fat: '',
  iron: '',
  vitaminB12: '',
  zinc: '',
  selenium: '',
  proteinInfo: '',
  fatInfo: '',
  vitaminsText: '',
  benefits: '',
  balancedDietNote: '',
  image: defaultGoatImg,
}

export default function AdminNutritionTab({ onNotify }) {
  const { nutritionItems, addNutritionItem, updateNutritionItem, deleteNutritionItem } = useStore()
  const [modalOpen, setModalOpen] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [error, setError] = useState('')

  const openAdd = () => {
    setEditingId(null)
    setForm(EMPTY_FORM)
    setError('')
    setModalOpen(true)
  }

  const openEdit = (item) => {
    setEditingId(item.id)
    setForm({
      name: item.name || '',
      category: item.category || 'Muscle Cut',
      servingBasis: item.servingBasis || 'Per 100g, raw edible portion',
      dataQuality: item.dataQuality || 'Approximate reference estimate',
      overview: item.overview || '',
      calories: item.metrics?.calories || '',
      protein: item.metrics?.protein || '',
      fat: item.metrics?.fat || '',
      iron: item.metrics?.iron || '',
      vitaminB12: item.metrics?.vitaminB12 || '',
      zinc: item.metrics?.zinc || '',
      selenium: item.metrics?.selenium || '',
      proteinInfo: item.proteinInfo || '',
      fatInfo: item.fatInfo || '',
      vitaminsText: Array.isArray(item.vitaminsAndMinerals)
        ? item.vitaminsAndMinerals.join(', ')
        : '',
      benefits: item.benefits || '',
      balancedDietNote: item.balancedDietNote || '',
      image: item.image || defaultGoatImg,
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
    if (!form.name.trim()) {
      setError('Please enter a name for the nutrition post.')
      return
    }
    const payload = {
      name: form.name.trim(),
      category: form.category,
      servingBasis: form.servingBasis.trim() || 'Per 100g, raw edible portion',
      dataQuality: form.dataQuality.trim() || 'Approximate reference estimate',
      overview: form.overview.trim(),
      image: form.image.trim() || defaultGoatImg,
      metrics: {
        calories: form.calories.trim() || '—',
        protein: form.protein.trim() || '—',
        fat: form.fat.trim() || '—',
        iron: form.iron.trim() || '—',
        vitaminB12: form.vitaminB12.trim() || '—',
        zinc: form.zinc.trim() || '—',
        selenium: form.selenium.trim() || '—',
      },
      proteinInfo: form.proteinInfo.trim(),
      fatInfo: form.fatInfo.trim(),
      vitaminsAndMinerals: form.vitaminsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      benefits: form.benefits.trim(),
      balancedDietNote: form.balancedDietNote.trim(),
    }

    try {
      if (editingId) {
        await updateNutritionItem(editingId, payload)
        onNotify(`Updated nutrition post "${payload.name}".`)
      } else {
        await addNutritionItem(payload)
        onNotify(`Added nutrition post "${payload.name}".`)
      }
      setModalOpen(false)
    } catch (err) {
      setError(err.message || 'Could not save nutrition post.')
    }
  }

  const handleDelete = async (item) => {
    if (!window.confirm(`Delete nutrition post "${item.name}"?`)) return
    try {
      await deleteNutritionItem(item.id)
      onNotify(`Deleted nutrition post "${item.name}".`)
    } catch (err) {
      onNotify(err.message || 'Could not delete nutrition post.', 'error')
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <h2 className="font-serif text-3xl font-semibold text-forest-900">Nutrition Posts</h2>
          <p className="text-sm text-ink-700">
            Edit per-100g nutritional profiles, benefits, and balanced diet guidance shown on the Nutrition page and Home.
          </p>
        </div>
        <button type="button" onClick={openAdd} className="btn-gold shrink-0 self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          Add Nutrition Post
        </button>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {nutritionItems.map((item) => (
          <article key={item.id} className="surface-card flex flex-col overflow-hidden sm:flex-row">
            <img
              src={item.image}
              alt={item.name}
              className="aspect-[4/3] w-full object-cover sm:aspect-auto sm:w-40 sm:shrink-0"
            />
            <div className="flex flex-1 flex-col p-5">
              <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-gold-600">
                {item.category} &bull; {item.servingBasis}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-forest-900">
                {item.name}
              </h3>
              <dl className="mt-3 grid grid-cols-3 gap-2 rounded-lg bg-cream-50 p-2.5 text-xs">
                <div>
                  <dt className="text-ink-500">Protein</dt>
                  <dd className="font-bold text-forest-900">{item.metrics?.protein}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Fat</dt>
                  <dd className="font-bold text-forest-900">{item.metrics?.fat}</dd>
                </div>
                <div>
                  <dt className="text-ink-500">Iron</dt>
                  <dd className="font-bold text-forest-900">{item.metrics?.iron}</dd>
                </div>
              </dl>
              <div className="mt-4 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(item)}
                  className="btn-outline !px-3.5 !py-1.5 !text-xs"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit Guide
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(item)}
                  aria-label={`Delete ${item.name}`}
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-red-200 bg-white text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      {/* Editor Modal */}
      <AdminModal
        open={modalOpen}
        title={editingId ? 'Edit Nutrition Post' : 'Add Nutrition Post'}
        subtitle="Use approximate reference values per 100 g raw edible portion. Avoid medical cure claims."
        onClose={() => setModalOpen(false)}
        maxWidth="max-w-3xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          {error && (
            <p className="rounded-xl bg-red-50 px-3.5 py-2 text-xs font-semibold text-red-700">
              {error}
            </p>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">Goat Part Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                placeholder="e.g. Goat Trotters (Paya)"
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
              <label className="field-label">Serving Basis</label>
              <input
                type="text"
                value={form.servingBasis}
                onChange={(e) => setForm((p) => ({ ...p, servingBasis: e.target.value }))}
                className="field-input"
              />
            </div>
            <div>
              <label className="field-label">Reference Status Label</label>
              <input
                type="text"
                value={form.dataQuality}
                onChange={(e) => setForm((p) => ({ ...p, dataQuality: e.target.value }))}
                className="field-input"
              />
            </div>
          </div>

          <div className="rounded-xl border border-cream-200 bg-cream-50 p-4">
            <p className="mb-3 text-xs font-bold uppercase tracking-wider text-forest-900">
              Nutrient Metrics (per 100g)
            </p>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ['calories', 'Calories', '109 kcal'],
                ['protein', 'Protein', '20.6 g'],
                ['fat', 'Fat', '2.3 g'],
                ['iron', 'Iron', '2.8 mg'],
                ['vitaminB12', 'Vit. B12', '1.1 mcg'],
                ['zinc', 'Zinc', '4.0 mg'],
                ['selenium', 'Selenium', '8.8 mcg'],
              ].map(([key, label, placeholder]) => (
                <div key={key}>
                  <label className="mb-1 block text-[11px] font-semibold text-ink-700">
                    {label}
                  </label>
                  <input
                    type="text"
                    value={form[key]}
                    onChange={(e) => setForm((p) => ({ ...p, [key]: e.target.value }))}
                    placeholder={placeholder}
                    className="field-input !bg-white !py-2 text-xs"
                  />
                </div>
              ))}
            </div>
          </div>

          <div>
            <label className="field-label">Overview</label>
            <textarea
              rows={2}
              value={form.overview}
              onChange={(e) => setForm((p) => ({ ...p, overview: e.target.value }))}
              className="field-input resize-y"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">Protein Info</label>
              <textarea
                rows={2}
                value={form.proteinInfo}
                onChange={(e) => setForm((p) => ({ ...p, proteinInfo: e.target.value }))}
                className="field-input resize-y"
              />
            </div>
            <div>
              <label className="field-label">Fat Info</label>
              <textarea
                rows={2}
                value={form.fatInfo}
                onChange={(e) => setForm((p) => ({ ...p, fatInfo: e.target.value }))}
                className="field-input resize-y"
              />
            </div>
          </div>

          <div>
            <label className="field-label">Vitamins &amp; Minerals (comma separated)</label>
            <input
              type="text"
              value={form.vitaminsText}
              onChange={(e) => setForm((p) => ({ ...p, vitaminsText: e.target.value }))}
              placeholder="Iron (2.8 mg), Zinc (4.0 mg), Vitamin B12, Potassium"
              className="field-input"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="field-label">General Nutritional Role</label>
              <textarea
                rows={2}
                value={form.benefits}
                onChange={(e) => setForm((p) => ({ ...p, benefits: e.target.value }))}
                className="field-input resize-y"
              />
            </div>
            <div>
              <label className="field-label">Balanced Diet Guidance</label>
              <textarea
                rows={2}
                value={form.balancedDietNote}
                onChange={(e) => setForm((p) => ({ ...p, balancedDietNote: e.target.value }))}
                className="field-input resize-y"
              />
            </div>
          </div>

          <div className="rounded-xl border border-cream-200 bg-cream-50 p-4">
            <label className="field-label">Image</label>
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
              {editingId ? 'Save Guide' : 'Publish Guide'}
            </button>
          </div>
        </form>
      </AdminModal>
    </div>
  )
}
