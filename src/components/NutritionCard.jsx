import { useState } from 'react'
import { ChevronDown, ChevronUp, Info } from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

export default function NutritionCard({ item, index = 0 }) {
  const [expanded, setExpanded] = useState(false)

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{ duration: 0.45, delay: Math.min(index * 0.04, 0.2) }}
      className="surface-card flex flex-col overflow-hidden"
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-200">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover"
        />
        <span className="absolute left-3.5 top-3.5 rounded-full bg-forest-950/90 px-3 py-1 text-[11px] font-semibold text-cream-50">
          {item.category}
        </span>
        <span className="absolute bottom-3 left-3.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold text-forest-900 shadow-sm">
          {item.servingBasis}
        </span>
      </div>

      <div className="flex flex-1 flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-serif text-2xl font-semibold text-forest-900 leading-tight">
            {item.name}
          </h3>
        </div>
        <p className="mt-1 inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-gold-600">
          <Info className="h-3.5 w-3.5" />
          {item.dataQuality}
        </p>

        <p className="mt-3 text-sm leading-relaxed text-ink-700">{item.overview}</p>

        {/* Key Macro / Micronutrient Snapshot */}
        <dl className="mt-5 grid grid-cols-3 gap-2.5 rounded-xl border border-cream-200 bg-cream-50 p-3.5">
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-ink-500">Calories</dt>
            <dd className="mt-0.5 text-sm font-bold text-forest-900">{item.metrics.calories}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-ink-500">Protein</dt>
            <dd className="mt-0.5 text-sm font-bold text-forest-900">{item.metrics.protein}</dd>
          </div>
          <div>
            <dt className="text-[10px] font-bold uppercase tracking-wider text-ink-500">Fat</dt>
            <dd className="mt-0.5 text-sm font-bold text-forest-900">{item.metrics.fat}</dd>
          </div>
          <div className="border-t border-cream-200 pt-2">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-ink-500">Iron</dt>
            <dd className="mt-0.5 text-xs font-semibold text-ink-900">{item.metrics.iron}</dd>
          </div>
          <div className="border-t border-cream-200 pt-2">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-ink-500">Vit. B12</dt>
            <dd className="mt-0.5 text-xs font-semibold text-ink-900">{item.metrics.vitaminB12}</dd>
          </div>
          <div className="border-t border-cream-200 pt-2">
            <dt className="text-[10px] font-bold uppercase tracking-wider text-ink-500">Zinc</dt>
            <dd className="mt-0.5 text-xs font-semibold text-ink-900">{item.metrics.zinc}</dd>
          </div>
        </dl>

        {/* Expandable detailed guidance */}
        <div className="mt-4 pt-3 border-t border-cream-200">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-[0.1em] text-forest-900 hover:text-gold-600 transition-colors"
            aria-expanded={expanded}
          >
            <span>{expanded ? 'Hide Detailed Breakdown' : 'Read Full Nutrition Notes'}</span>
            {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.25 }}
                className="overflow-hidden"
              >
                <div className="mt-4 space-y-3 text-sm leading-relaxed text-ink-700">
                  <div>
                    <h4 className="font-semibold text-forest-900">Protein &amp; Fat</h4>
                    <p className="mt-0.5">{item.proteinInfo} {item.fatInfo}</p>
                  </div>
                  <div>
                    <h4 className="font-semibold text-forest-900">Vitamins &amp; Minerals</h4>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {item.vitaminsAndMinerals.map((nutrient) => (
                        <span
                          key={nutrient}
                          className="rounded-full bg-forest-50 border border-forest-100 px-2.5 py-0.5 text-xs font-medium text-forest-900"
                        >
                          {nutrient}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div>
                    <h4 className="font-semibold text-forest-900">General Nutritional Role</h4>
                    <p className="mt-0.5">{item.benefits}</p>
                  </div>
                  <div className="rounded-xl bg-cream-100 p-3 text-xs leading-relaxed text-ink-700">
                    <strong className="text-forest-900">In a balanced diet:</strong>{' '}
                    {item.balancedDietNote}
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </motion.article>
  )
}
