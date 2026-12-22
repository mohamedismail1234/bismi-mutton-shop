import { useState, useMemo, useCallback } from 'react'
import { motion } from 'framer-motion'
import { ZoomIn } from 'lucide-react'
import { GALLERY_CATEGORIES } from '../data/gallery'
import { useStore } from '../hooks/useStore'
import ImageLightbox from '../components/ImageLightbox'
import { SITE_CONFIG } from '../data/siteConfig'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export default function Gallery() {
  useDocumentTitle(
    'Gallery',
    'Browse photographs of BISMI MUTTON SHOP — our spotless interior, fresh goat meat cuts, hygienic cutting preparation, and varieties.'
  )

  const { galleryItems } = useStore()
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [lightboxIndex, setLightboxIndex] = useState(null)

  const filteredItems = useMemo(() => {
    if (selectedCategory === 'All') return galleryItems
    return galleryItems.filter((item) => item.category === selectedCategory)
  }, [galleryItems, selectedCategory])

  const handleClose = useCallback(() => setLightboxIndex(null), [])
  const handlePrev = useCallback(() => {
    setLightboxIndex((prev) =>
      prev === null ? null : (prev - 1 + filteredItems.length) % filteredItems.length
    )
  }, [filteredItems.length])
  const handleNext = useCallback(() => {
    setLightboxIndex((prev) => (prev === null ? null : (prev + 1) % filteredItems.length))
  }, [filteredItems.length])

  const handleCategoryChange = (category) => {
    setSelectedCategory(category)
    setLightboxIndex(null)
  }

  return (
    <div>
      {/* Header */}
      <section className="bg-forest-950 py-16 text-cream-50 sm:py-20">
        <div className="container-bismi">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
            Visual Showcase
          </p>
          <h1 className="mt-3 font-serif text-4xl font-semibold text-white sm:text-5xl lg:text-6xl">
            Our Shop Gallery
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-cream-100/82">
            Explore our clean retail space, daily cutting craftsmanship, and fresh goat meat
            varieties at {SITE_CONFIG.businessName}. Click any photograph to enlarge.
          </p>
        </div>
      </section>

      {/* Filter & Grid */}
      <section className="py-14 sm:py-20 bg-cream-100">
        <div className="container-bismi">
          {/* Category Filter Chips */}
          <div
            role="tablist"
            aria-label="Filter gallery by category"
            className="flex flex-wrap items-center gap-2.5"
          >
            {GALLERY_CATEGORIES.map((category) => {
              const active = selectedCategory === category
              return (
                <button
                  key={category}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => handleCategoryChange(category)}
                  className={`rounded-full px-4 py-2 text-xs sm:text-sm font-semibold transition-all ${
                    active
                      ? 'bg-forest-900 text-cream-50 shadow-sm'
                      : 'border border-cream-300 bg-white text-ink-700 hover:border-forest-700 hover:text-forest-900'
                  }`}
                >
                  {category}
                </button>
              )
            })}
          </div>

          <p className="mt-4 text-xs text-ink-500">
            Showing {filteredItems.length} {filteredItems.length === 1 ? 'photo' : 'photos'}
            {selectedCategory !== 'All' ? ` in "${selectedCategory}"` : ''} &bull; Click any photo
            to view full size.
          </p>

          {/* Responsive Image Grid */}
          <div className="mt-8 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filteredItems.map((item, idx) => (
              <motion.button
                key={item.id}
                type="button"
                layout
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.3 }}
                onClick={() => setLightboxIndex(idx)}
                className="surface-card group overflow-hidden text-left"
              >
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-cream-200">
                  <img
                    src={item.image}
                    alt={item.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-forest-950/0 transition-colors duration-300 group-hover:bg-forest-950/35 flex items-center justify-center">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-forest-900 opacity-0 scale-90 transition-all duration-300 group-hover:opacity-100 group-hover:scale-100 shadow-lg">
                      <ZoomIn className="h-5 w-5" />
                    </span>
                  </div>
                </div>
                <div className="p-5">
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-gold-600">
                    {item.category}
                  </p>
                  <h2 className="mt-1 font-serif text-2xl font-semibold text-forest-900">
                    {item.title}
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-ink-700 line-clamp-2">
                    {item.caption}
                  </p>
                </div>
              </motion.button>
            ))}
          </div>
        </div>
      </section>

      <ImageLightbox
        items={filteredItems}
        activeIndex={lightboxIndex}
        onClose={handleClose}
        onPrev={handlePrev}
        onNext={handleNext}
      />
    </div>
  )
}
