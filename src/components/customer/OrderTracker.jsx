import { Check, XCircle, Clock } from 'lucide-react'
import {
  CUSTOMER_ORDER_STAGES,
  TERMINAL_COMPLETED_STATUSES,
  getOrderStageIndex,
} from '../../services/customerService'

export default function OrderTracker({ status, cancelReason = '' }) {
  if (status === 'Cancelled') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50/90 p-4">
        <div className="flex items-start gap-3">
          <XCircle className="h-5 w-5 shrink-0 text-red-600 mt-0.5" />
          <div>
            <p className="text-sm font-bold text-red-800">Order Cancelled</p>
            <p className="mt-0.5 text-xs text-red-700">
              {cancelReason || 'This order was cancelled. Place a fresh booking anytime you need mutton.'}
            </p>
          </div>
        </div>
      </div>
    )
  }

  const isFinished = TERMINAL_COMPLETED_STATUSES.has(status)
  const currentIdx = getOrderStageIndex(status)

  return (
    <div className="w-full overflow-x-auto pb-1">
      <ol className="flex min-w-[540px] items-start justify-between gap-2">
        {CUSTOMER_ORDER_STAGES.map((stage, idx) => {
          const isCompleted = idx < currentIdx || (isFinished && idx === currentIdx)
          const isCurrent = idx === currentIdx && !isFinished
          const isLast = idx === CUSTOMER_ORDER_STAGES.length - 1
          let stageLabel = stage
          if (idx === 3 && status === 'Ready for Pickup') stageLabel = 'Ready for Pickup'
          if (idx === 5 && status === 'Completed') stageLabel = 'Completed'

          return (
            <li key={stage} className="relative flex flex-1 flex-col items-center text-center">
              {/* Connector line */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-4 h-0.5 w-full -translate-y-1/2 ${
                    idx < currentIdx ? 'bg-[#6B1220]' : 'bg-neutral-200'
                  }`}
                />
              )}

              {/* Stage node */}
              <span
                className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full border-2 text-xs font-bold transition-colors ${
                  isCompleted
                    ? 'border-[#6B1220] bg-[#6B1220] text-white'
                    : isCurrent
                      ? 'border-[#C5A255] bg-[#C5A255] text-[#2D080E] ring-4 ring-[#C5A255]/25'
                      : 'border-neutral-300 bg-white text-neutral-400'
                }`}
              >
                {isCompleted ? (
                  <Check className="h-4 w-4" />
                ) : isCurrent ? (
                  <Clock className="h-3.5 w-3.5" />
                ) : (
                  idx + 1
                )}
              </span>

              <span
                className={`mt-2 max-w-[90px] text-[11px] leading-tight ${
                  isCompleted
                    ? 'font-semibold text-[#6B1220]'
                    : isCurrent
                      ? 'font-bold text-[#4A0D16]'
                      : 'font-medium text-neutral-400'
                }`}
              >
                {stageLabel}
              </span>
            </li>
          )
        })}
      </ol>
    </div>
  )
}
