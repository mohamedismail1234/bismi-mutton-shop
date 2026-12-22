import { Link } from 'react-router-dom'
import { Info, ShieldAlert, ArrowRight, Flame, Beef, Droplets, Sparkles, Atom, Pill } from 'lucide-react'
import { KEY_NUTRIENTS, NUTRITION_DISCLAIMER } from '../data/nutrition'
import { useStore } from '../hooks/useStore'
import NutritionCard from '../components/NutritionCard'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const NUTRIENT_ICONS = {
  protein: Beef,
  iron: Droplets,
  b12: Pill,
  zinc: ShieldAlert,
  selenium: Atom,
  'b-vitamins': Sparkles,
}

export default function Nutrition() {
  useDocumentTitle(
    'Goat Meat Nutrition',
    'Discover the approximate nutritional value of goat meat and organ cuts per 100g raw edible portion — protein, iron, vitamin B12, zinc, and selenium.'
  )

  const { nutritionItems } = useStore()

  return (
    <div>
      {/* Hero Banner */}
      <section className="bg-forest-950 py-16 text-cream-50 sm:py-20">
        <div className="container-bismi">
          <p className="text-xs font-bold uppercase tracking-[0.24em] text-gold-400">
            Educational Guide &bull; Per 100g Raw Edible Portion
          </p>
          <h1 className="mt-3 max-w-4xl font-serif text-4xl font-semibold leading-tight text-white sm:text-5xl lg:text-6xl">
            Discover the Nutritional Value of Goat Meat
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-cream-100/82">
            A clear, honest guide to what different goat meat cuts and traditional organs bring to
            your family table — written in simple everyday language.
          </p>
        </div>
      </section>

      {/* Transparency Banner */}
      <section className="bg-gold-100/80 border-b border-gold-500/30">
        <div className="container-bismi py-5 flex items-start gap-3 text-xs sm:text-sm leading-relaxed text-ink-900">
          <Info className="h-5 w-5 shrink-0 mt-0.5 text-gold-600" />
          <p>
            <strong>Important Reference Note:</strong> All figures below are approximate typical
            values <strong>per 100 grams of raw edible portion</strong>. Values for muscle cuts
            reference USDA FoodData Central data; individual organ and bone-in cuts reflect
            approximate small-ruminant composition ranges. Cooking method, fat trimming, oil, and
            spices change the final dish.
          </p>
        </div>
      </section>

      {/* All 8 Goat Parts Nutrition Grid */}
      <section className="py-16 sm:py-20 bg-cream-100">
        <div className="container-bismi">
          <div className="max-w-2xl">
            <p className="eyebrow">Cut-by-Cut Overview</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl lg:text-5xl">
              Eight Cuts, Eight Profiles
            </h2>
            <p className="mt-2.5 text-sm leading-relaxed text-ink-700 sm:text-base">
              Tap &ldquo;Read Full Nutrition Notes&rdquo; on any card to explore protein, fat,
              vitamins, minerals, and balanced-diet tips.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {nutritionItems.map((item, idx) => (
              <NutritionCard key={item.id} item={item} index={idx} />
            ))}
          </div>
        </div>
      </section>

      {/* Detailed Comparison Table */}
      <section className="py-16 sm:py-20 bg-white border-y border-cream-200">
        <div className="container-bismi">
          <div className="max-w-2xl">
            <p className="eyebrow">Side-by-Side Reference</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl">
              Approximate Nutrient Comparison
            </h2>
            <p className="mt-2 text-sm text-ink-700">
              Values per <strong>100 g raw edible portion</strong> (approximate reference estimates;
              not lab-verified batch values).
            </p>
          </div>

          <p className="mt-6 text-xs font-medium text-ink-500 md:hidden">
            Swipe table sideways to compare all nutrients &rarr;
          </p>

          <div className="mt-3 md:mt-8 overflow-x-auto rounded-2xl border border-cream-300 shadow-[0_12px_30px_-18px_rgba(21,52,37,0.18)]">
            <table className="w-full min-w-[720px] border-collapse text-left text-sm">
              <thead>
                <tr className="bg-forest-900 text-cream-50 text-xs uppercase tracking-wider">
                  <th className="px-4 py-3.5 font-semibold">Goat Part</th>
                  <th className="px-4 py-3.5 font-semibold">Energy</th>
                  <th className="px-4 py-3.5 font-semibold">Protein</th>
                  <th className="px-4 py-3.5 font-semibold">Fat</th>
                  <th className="px-4 py-3.5 font-semibold">Iron</th>
                  <th className="px-4 py-3.5 font-semibold">Vitamin B12</th>
                  <th className="px-4 py-3.5 font-semibold">Zinc</th>
                  <th className="px-4 py-3.5 font-semibold">Selenium</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cream-200 bg-white">
                {nutritionItems.map((item) => (
                  <tr key={item.id} className="hover:bg-cream-50/80 transition-colors">
                    <td className="px-4 py-3.5 font-semibold text-forest-900">
                      {item.name}
                      <span className="block text-[11px] font-normal text-ink-500">
                        {item.category}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-ink-700">{item.metrics.calories}</td>
                    <td className="px-4 py-3.5 font-semibold text-forest-900">
                      {item.metrics.protein}
                    </td>
                    <td className="px-4 py-3.5 text-ink-700">{item.metrics.fat}</td>
                    <td className="px-4 py-3.5 text-ink-700">{item.metrics.iron}</td>
                    <td className="px-4 py-3.5 text-ink-700">{item.metrics.vitaminB12}</td>
                    <td className="px-4 py-3.5 text-ink-700">{item.metrics.zinc}</td>
                    <td className="px-4 py-3.5 text-ink-700">{item.metrics.selenium}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      {/* Key Nutrients Deep Dive */}
      <section className="py-16 sm:py-20 bg-cream-50">
        <div className="container-bismi">
          <div className="mx-auto max-w-2xl text-center">
            <p className="eyebrow justify-center">Essential Micronutrients</p>
            <h2 className="mt-2 font-serif text-3xl font-semibold text-forest-900 sm:text-4xl lg:text-5xl">
              Key Nutrients in Goat Meat
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-700 sm:text-base">
              Simple explanations of how protein, iron, vitamin B12, zinc, selenium, and B-vitamins
              fit into everyday nutrition.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {KEY_NUTRIENTS.map((nutrient) => {
              const Icon = NUTRIENT_ICONS[nutrient.id] || Flame
              return (
                <div key={nutrient.id} className="surface-card p-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-forest-900 text-gold-400">
                      <Icon className="h-5 w-5" />
                    </span>
                    <span className="rounded-full bg-cream-200 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-700">
                      {nutrient.highlight}
                    </span>
                  </div>
                  <h3 className="mt-4 font-serif text-2xl font-semibold text-forest-900">
                    {nutrient.name}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-ink-700">{nutrient.role}</p>
                  <p className="mt-3 border-t border-cream-200 pt-3 text-xs leading-relaxed text-ink-500">
                    <strong className="text-forest-900">Where found:</strong> {nutrient.sources}
                  </p>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Honest Disclaimer & CTA */}
      <section className="py-14 bg-cream-100 border-t border-cream-200">
        <div className="container-bismi space-y-8">
          <div className="rounded-2xl border border-cream-300 bg-white p-6 text-xs sm:text-sm leading-relaxed text-ink-700">
            <h3 className="font-serif text-xl font-semibold text-forest-900">
              Nutritional Reference &amp; Health Disclaimer
            </h3>
            <p className="mt-2">{NUTRITION_DISCLAIMER}</p>
          </div>

          <div className="flex flex-col items-center justify-between gap-4 rounded-2xl bg-forest-900 px-6 py-8 text-center text-cream-50 sm:flex-row sm:text-left sm:px-8">
            <div>
              <h3 className="font-serif text-2xl font-semibold text-white sm:text-3xl">
                Ready to pick your cuts for this week?
              </h3>
              <p className="mt-1 text-sm text-cream-100/80">
                Reserve fresh goat meat cuts and specialty items directly online.
              </p>
            </div>
            <Link to="/booking" className="btn-gold shrink-0">
              Book Fresh Mutton
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  )
}
