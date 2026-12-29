import { useEffect, useRef, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Camera, Edit3, Loader2, Save, Trash2, User, X } from 'lucide-react'
import { useCustomerAuth } from '../../hooks/useCustomerAuth'
import { fetchCustomerProfile, updateCustomerProfile } from '../../services/customerService'
import { readImageFileAsDataUrl } from '../../utils/imageUpload'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const EMPTY_FORM = {
  fullName: '',
  mobile: '',
  email: '',
  profilePicture: '',
  deliveryAddress: '',
  city: '',
  district: '',
  state: '',
  pincode: '',
}

function getInitials(name) {
  return String(name || 'C')
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('')
}

export default function CustomerProfilePage() {
  useDocumentTitle('My Profile', 'Manage your BISMI MUTTON SHOP customer profile and delivery address.')
  const { notify } = useOutletContext() || {}
  const { updateLocalCustomer } = useCustomerAuth()

  const fileInputRef = useRef(null)
  const [profile, setProfile] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)

  useEffect(() => {
    let active = true
    fetchCustomerProfile()
      .then((data) => {
        if (!active) return
        setProfile(data)
        setForm({
          fullName: data.fullName || '',
          mobile: data.mobile || '',
          email: data.email || '',
          profilePicture: data.profilePicture || '',
          deliveryAddress: data.deliveryAddress || '',
          city: data.city || '',
          district: data.district || '',
          state: data.state || '',
          pincode: data.pincode || '',
        })
        updateLocalCustomer(data)
      })
      .catch((err) => {
        if (active) setLoadError(err.message || 'Unable to load your profile.')
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [updateLocalCustomer])

  const handleChange = (field, value) => {
    setForm((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: '' }))
  }

  const handlePhotoChange = async (e) => {
    const file = e.target.files?.[0]
    e.target.value = ''
    if (!file) return

    setUploadingPhoto(true)
    try {
      const dataUrl = await readImageFileAsDataUrl(file, 360, 0.8)
      setForm((prev) => ({ ...prev, profilePicture: dataUrl }))
      if (!editing) {
        const updated = await updateCustomerProfile({ ...form, profilePicture: dataUrl })
        setProfile(updated)
        updateLocalCustomer(updated)
        notify?.('Profile picture updated successfully.')
      }
    } catch (err) {
      notify?.(err.message || 'Failed to upload image.', 'error')
    } finally {
      setUploadingPhoto(false)
    }
  }

  const handleRemovePhoto = async () => {
    setForm((prev) => ({ ...prev, profilePicture: '' }))
    if (!editing && profile) {
      try {
        const updated = await updateCustomerProfile({ ...form, profilePicture: '' })
        setProfile(updated)
        updateLocalCustomer(updated)
        notify?.('Profile picture removed.')
      } catch (err) {
        notify?.(err.message || 'Could not remove profile picture.', 'error')
      }
    }
  }

  const validate = () => {
    const next = {}
    const rawMobile = form.mobile.trim()
    const cleanMobile = rawMobile.replace(/\D/g, '').slice(-10)
    if (form.fullName.trim().length < 2) {
      next.fullName = 'Full name must be at least 2 characters.'
    }
    if (rawMobile && !/^[6-9]\d{9}$/.test(cleanMobile)) {
      next.mobile = 'Enter a valid 10-digit Indian mobile number.'
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = 'Enter a valid email address.'
    }
    if (form.pincode.trim() && !/^\d{6}$/.test(form.pincode.trim())) {
      next.pincode = 'Pincode must be exactly 6 digits.'
    }
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSave = async (e) => {
    e.preventDefault()
    if (!validate()) return

    setSaving(true)
    try {
      const payload = {
        ...form,
        fullName: form.fullName.trim(),
        mobile: form.mobile.trim() ? form.mobile.replace(/\D/g, '').slice(-10) : '',
        email: form.email.trim(),
        deliveryAddress: form.deliveryAddress.trim(),
        city: form.city.trim(),
        district: form.district.trim(),
        state: form.state.trim(),
        pincode: form.pincode.trim(),
      }
      const updated = await updateCustomerProfile(payload)
      setProfile(updated)
      setForm({
        fullName: updated.fullName || '',
        mobile: updated.mobile || '',
        email: updated.email || '',
        profilePicture: updated.profilePicture || '',
        deliveryAddress: updated.deliveryAddress || '',
        city: updated.city || '',
        district: updated.district || '',
        state: updated.state || '',
        pincode: updated.pincode || '',
      })
      updateLocalCustomer(updated)
      setEditing(false)
      notify?.('Profile changes saved successfully.')
    } catch (err) {
      notify?.(err.message || 'Could not save profile changes.', 'error')
    } finally {
      setSaving(false)
    }
  }

  const handleCancel = () => {
    if (profile) {
      setForm({
        fullName: profile.fullName || '',
        mobile: profile.mobile || '',
        email: profile.email || '',
        profilePicture: profile.profilePicture || '',
        deliveryAddress: profile.deliveryAddress || '',
        city: profile.city || '',
        district: profile.district || '',
        state: profile.state || '',
        pincode: profile.pincode || '',
      })
    }
    setErrors({})
    setEditing(false)
  }

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-8 w-48 rounded-lg bg-neutral-200" />
        <div className="rounded-2xl border border-neutral-200 bg-white p-6 space-y-5">
          <div className="flex items-center gap-4">
            <div className="h-20 w-20 rounded-full bg-neutral-200" />
            <div className="space-y-2">
              <div className="h-5 w-40 rounded bg-neutral-200" />
              <div className="h-3.5 w-28 rounded bg-neutral-200" />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="h-12 rounded-xl bg-neutral-100" />
            ))}
          </div>
        </div>
      </div>
    )
  }

  if (loadError) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
        <p className="font-semibold">Could not load your profile</p>
        <p className="mt-1">{loadError}</p>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-serif text-3xl font-semibold text-[#4A0D16]">My Profile</h1>
          <p className="mt-0.5 text-sm text-neutral-500">
            Keep your contact and delivery details up to date for smooth orders.
          </p>
        </div>

        {!editing ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-2 rounded-xl bg-[#6B1220] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#520D18]"
          >
            <Edit3 className="h-4 w-4 text-[#D8B970]" />
            Edit Profile
          </button>
        ) : (
          <button
            type="button"
            onClick={handleCancel}
            className="inline-flex items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50"
          >
            <X className="h-4 w-4" />
            Cancel
          </button>
        )}
      </div>

      {/* Main Profile Card */}
      <form
        onSubmit={handleSave}
        noValidate
        className="overflow-hidden rounded-2xl border border-neutral-200 bg-white shadow-sm"
      >
        {/* Top Banner + Avatar */}
        <div className="border-b border-neutral-100 bg-gradient-to-r from-[#4A0D16] to-[#6B1220] px-6 py-6 text-white sm:px-8">
          <div className="flex flex-col items-start gap-5 sm:flex-row sm:items-center">
            <div className="relative">
              {form.profilePicture ? (
                <img
                  src={form.profilePicture}
                  alt={form.fullName || 'Customer avatar'}
                  className="h-20 w-20 rounded-full border-3 border-[#C5A255] object-cover shadow-md"
                />
              ) : (
                <div className="flex h-20 w-20 items-center justify-center rounded-full border-3 border-[#C5A255] bg-[#3B0A11] font-serif text-2xl font-bold text-[#D8B970]">
                  {getInitials(form.fullName) || <User className="h-8 w-8" />}
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handlePhotoChange}
                className="sr-only"
              />
              <button
                type="button"
                disabled={uploadingPhoto}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Upload profile picture"
                className="absolute -bottom-1 -right-1 inline-flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-[#C5A255] text-[#2D080E] shadow-md transition-transform hover:scale-105 disabled:opacity-60"
              >
                {uploadingPhoto ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Camera className="h-3.5 w-3.5" />
                )}
              </button>
            </div>

            <div className="flex-1">
              <h2 className="font-serif text-2xl font-semibold text-white">
                {profile?.fullName || 'Customer'}
              </h2>
              <p className="mt-0.5 text-xs text-white/75">
                Customer ID: <span className="font-mono text-[#D8B970]">{profile?.customerId}</span>
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="rounded-lg border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-white/20"
                >
                  Change Photo
                </button>
                {form.profilePicture && (
                  <button
                    type="button"
                    onClick={handleRemovePhoto}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/20 px-3 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:bg-red-900/50 hover:text-white"
                  >
                    <Trash2 className="h-3 w-3" />
                    Remove
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Form Fields */}
        <div className="grid grid-cols-1 gap-5 p-6 sm:grid-cols-2 sm:p-8">
          <Field
            id="pf-name"
            label="Full Name"
            required
            value={form.fullName}
            disabled={!editing}
            error={errors.fullName}
            onChange={(val) => handleChange('fullName', val)}
            placeholder="Your full name"
          />

          <Field
            id="pf-mobile"
            label="Mobile Number"
            required={profile?.hasPassword !== false}
            type="tel"
            value={form.mobile}
            disabled={!editing}
            error={errors.mobile}
            onChange={(val) => handleChange('mobile', val)}
            placeholder="10-digit mobile number"
          />

          <Field
            id="pf-email"
            label="Email Address"
            type="email"
            value={form.email}
            disabled={!editing}
            error={errors.email}
            onChange={(val) => handleChange('email', val)}
            placeholder="you@example.com"
          />

          <Field
            id="pf-pincode"
            label="Pincode"
            inputMode="numeric"
            value={form.pincode}
            disabled={!editing}
            error={errors.pincode}
            onChange={(val) => handleChange('pincode', val.replace(/\D/g, '').slice(0, 6))}
            placeholder="6-digit pincode"
          />

          <div className="sm:col-span-2">
            <label
              htmlFor="pf-address"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600"
            >
              Delivery Address
            </label>
            <textarea
              id="pf-address"
              rows={2}
              disabled={!editing}
              value={form.deliveryAddress}
              onChange={(e) => handleChange('deliveryAddress', e.target.value)}
              placeholder="House / street name, landmark"
              className="w-full rounded-xl border border-neutral-300 bg-[#FAFAFB] px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none disabled:cursor-default disabled:border-neutral-200 disabled:bg-neutral-50 disabled:text-neutral-700"
            />
          </div>

          <Field
            id="pf-city"
            label="City / Town"
            value={form.city}
            disabled={!editing}
            onChange={(val) => handleChange('city', val)}
            placeholder="e.g. Peravurani"
          />

          <Field
            id="pf-district"
            label="District"
            value={form.district}
            disabled={!editing}
            onChange={(val) => handleChange('district', val)}
            placeholder="e.g. Thanjavur"
          />

          <Field
            id="pf-state"
            label="State"
            value={form.state}
            disabled={!editing}
            onChange={(val) => handleChange('state', val)}
            placeholder="e.g. Tamil Nadu"
          />
        </div>

        {editing && (
          <div className="flex flex-col-reverse gap-3 border-t border-neutral-100 bg-[#FAFAFB] px-6 py-4 sm:flex-row sm:justify-end sm:px-8">
            <button
              type="button"
              disabled={saving}
              onClick={handleCancel}
              className="rounded-xl border border-neutral-300 bg-white px-5 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-60"
            >
              Discard Changes
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#6B1220] px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-[#520D18] disabled:opacity-60"
            >
              {saving ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#D8B970]" />
                  Saving...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 text-[#D8B970]" />
                  Save Profile Changes
                </>
              )}
            </button>
          </div>
        )}
      </form>
    </div>
  )
}

function Field({
  id,
  label,
  value,
  onChange,
  disabled,
  error,
  required = false,
  type = 'text',
  inputMode,
  placeholder,
}) {
  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-neutral-600"
      >
        {label} {required && <span className="text-red-600">*</span>}
      </label>
      <input
        id={id}
        type={type}
        inputMode={inputMode}
        disabled={disabled}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className={`w-full rounded-xl border px-4 py-3 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none disabled:cursor-default disabled:border-neutral-200 disabled:bg-neutral-50 disabled:text-neutral-700 ${
          error ? 'border-red-500 bg-red-50/30' : 'border-neutral-300 bg-[#FAFAFB]'
        }`}
      />
      {error && <p className="mt-1 text-xs font-medium text-red-600">{error}</p>}
    </div>
  )
}
