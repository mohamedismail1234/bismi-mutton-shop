import { useState } from 'react'
import { AlertTriangle, Loader2 } from 'lucide-react'
import DashboardModal from './DashboardModal'

export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Keep It',
  confirmTone = 'danger',
  showReasonField = false,
  reasonPlaceholder = 'Optional reason...',
  loading = false,
  onConfirm,
  onClose,
}) {
  const [reason, setReason] = useState('')

  const handleClose = () => {
    setReason('')
    onClose()
  }

  const handleConfirm = () => {
    onConfirm(reason.trim())
  }

  return (
    <DashboardModal open={open} title={title} onClose={handleClose} maxWidth="max-w-md">
      <div className="space-y-4">
        <div className="flex items-start gap-3">
          <span
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
              confirmTone === 'danger' ? 'bg-red-50 text-red-600' : 'bg-[#6B1220]/10 text-[#6B1220]'
            }`}
          >
            <AlertTriangle className="h-5 w-5" />
          </span>
          <p className="text-sm leading-relaxed text-neutral-700">{description}</p>
        </div>

        {showReasonField && (
          <div>
            <label htmlFor="confirm-reason" className="mb-1.5 block text-xs font-semibold text-neutral-700">
              Reason <span className="font-normal text-neutral-400">(optional)</span>
            </label>
            <textarea
              id="confirm-reason"
              rows={2}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={reasonPlaceholder}
              className="w-full rounded-xl border border-neutral-300 bg-neutral-50 px-3.5 py-2.5 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-[#6B1220] focus:bg-white focus:outline-none"
            />
          </div>
        )}

        <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
          <button
            type="button"
            disabled={loading}
            onClick={handleClose}
            className="rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-semibold text-neutral-700 transition-colors hover:bg-neutral-50 disabled:opacity-60"
          >
            {cancelLabel}
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={handleConfirm}
            className={`inline-flex items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white transition-colors disabled:opacity-60 ${
              confirmTone === 'danger'
                ? 'bg-red-700 hover:bg-red-800'
                : 'bg-[#6B1220] hover:bg-[#520D18]'
            }`}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </DashboardModal>
  )
}
