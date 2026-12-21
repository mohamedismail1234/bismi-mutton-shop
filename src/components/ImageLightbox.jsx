import { useEffect } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

export default function ImageLightbox({ items, activeIndex, onClose, onPrev, onNext }) {
  const isOpen = activeIndex !== null && items[activeIndex]
  const current = isOpen ? items[activeIndex] : null

  useEffect(() => {
    if (!isOpen) return

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowLeft') onPrev()
      if (e.key === 'ArrowRight') onNext()
    }

    const originalOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    window.addEventListener('keydown', handleKey)

    return () => {
      document.body.style.overflow = originalOverflow
      window.removeEventListener('keydown', handleKey)
    }
  }, [isOpen, onClose, onPrev, onNext])

  return (
    <AnimatePresence>
      {isOpen && current && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-forest-950/95 p-4 sm:p-6 backdrop-blur-sm"
          onClick={onClose}
        >
          {/* Close button */}
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image preview"
            className="absolute right-4 top-4 sm:right-6 sm:top-6 z-10 inline-flex h-11 w-11 items-center justify-center rounded-full border border-cream-100/25 bg-forest-900/90 text-cream-50 transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-forest-950"
          >
            <X className="h-5 w-5" />
          </button>

          {/* Previous button */}
          {items.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onPrev()
              }}
              aria-label="Previous image"
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-10 inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-cream-100/25 bg-forest-900/90 text-cream-50 transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-forest-950"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>
          )}

          {/* Next button */}
          {items.length > 1 && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onNext()
              }}
              aria-label="Next image"
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-10 inline-flex h-11 w-11 sm:h-12 sm:w-12 items-center justify-center rounded-full border border-cream-100/25 bg-forest-900/90 text-cream-50 transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-forest-950"
            >
              <ChevronRight className="h-6 w-6" />
            </button>
          )}

          {/* Image & caption container */}
          <motion.div
            key={current.id}
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.96 }}
            transition={{ duration: 0.22 }}
            className="flex max-h-[88vh] w-full max-w-4xl flex-col items-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="overflow-hidden rounded-2xl border border-gold-500/25 bg-forest-900 shadow-2xl">
              <img
                src={current.image}
                alt={current.title}
                className="max-h-[68vh] w-auto max-w-full object-contain"
              />
            </div>
            <div className="mt-4 max-w-2xl text-center">
              <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-gold-400">
                {current.category} &bull; {activeIndex + 1} / {items.length}
              </p>
              <h3 className="mt-1 font-serif text-2xl font-semibold text-white">{current.title}</h3>
              <p className="mt-1.5 text-sm text-cream-100/80">{current.caption}</p>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
