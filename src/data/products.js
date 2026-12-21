import goatMeatImg from '../assets/images/goat-meat.jpg'
import goatLegImg from '../assets/images/goat-leg.jpg'
import goatShoulderImg from '../assets/images/goat-shoulder.jpg'
import goatRibsImg from '../assets/images/goat-ribs.jpg'
import goatLiverImg from '../assets/images/goat-liver.jpg'
import goatHeartImg from '../assets/images/goat-heart.jpg'
import goatBrainImg from '../assets/images/goat-brain.jpg'
import goatKidneyImg from '../assets/images/goat-kidney.svg'
import goatHeadImg from '../assets/images/goat-head.svg'

/**
 * Editable product catalog & sample pricing for BISMI MUTTON SHOP.
 *
 * NOTE: All prices below are SAMPLE PLACEHOLDER prices for display and
 * booking estimation only. Update `pricePerUnit` to match your daily shop rates.
 * To swap the illustrated placeholder SVGs for Goat Kidney and Goat Head with
 * real shop photographs, drop the photos into `src/assets/images/` and update
 * the imports above.
 */
export const IS_SAMPLE_PRICING = true

export const PRODUCTS = [
  {
    id: 'goat-meat',
    name: 'Goat Meat',
    tamilName: 'ஆட்டு இறைச்சி (கறி துண்டுகள்)',
    category: 'Prime Cuts',
    shortDescription:
      'Tender bone-in curry cut cubes balanced with lean meat and rich marrow bone for everyday gravies and biryani.',
    unit: 'Kg',
    allowedUnits: ['Kg'],
    minQty: 0.5,
    step: 0.5,
    pricePerUnit: 820, // Sample price (₹/kg) — editable
    image: goatMeatImg,
    featuredOnHome: false,
    tag: 'Everyday Classic',
    isPlaceholderImage: false,
  },
  {
    id: 'goat-leg',
    name: 'Goat Leg',
    tamilName: 'ஆட்டு கால் / தொடையிறைச்சி',
    category: 'Prime Cuts',
    shortDescription:
      'Naturally lean, well-trimmed hind leg cut ideal for slow-roasted dishes, rich curries, and family celebrations.',
    unit: 'Kg',
    allowedUnits: ['Kg', 'Pieces'],
    minQty: 0.5,
    step: 0.5,
    pricePerUnit: 880, // Sample price (₹/kg) — editable
    priceByUnit: { Kg: 880, Pieces: 1250 },
    image: goatLegImg,
    featuredOnHome: true,
    tag: 'Customer Favourite',
    isPlaceholderImage: false,
  },
  {
    id: 'goat-shoulder',
    name: 'Goat Shoulder',
    tamilName: 'ஆட்டு தோள் பட்டை',
    category: 'Prime Cuts',
    shortDescription:
      'Juicy, flavorful shoulder portion with fine marbling that turns fork-tender in traditional South Indian kulambu.',
    unit: 'Kg',
    allowedUnits: ['Kg'],
    minQty: 0.5,
    step: 0.5,
    pricePerUnit: 840, // Sample price (₹/kg) — editable
    image: goatShoulderImg,
    featuredOnHome: true,
    tag: 'Juicy Cut',
    isPlaceholderImage: false,
  },
  {
    id: 'goat-ribs',
    name: 'Goat Ribs',
    tamilName: 'ஆட்டு விலா எலும்பு (சாப்ஸ்)',
    category: 'Prime Cuts',
    shortDescription:
      'Neatly trimmed bone-in rib chops prized for pepper fry, pan-searing, and aromatic festive mutton biryani.',
    unit: 'Kg',
    allowedUnits: ['Kg'],
    minQty: 0.5,
    step: 0.5,
    pricePerUnit: 860, // Sample price (₹/kg) — editable
    image: goatRibsImg,
    featuredOnHome: true,
    tag: 'Chef Choice',
    isPlaceholderImage: false,
  },
  {
    id: 'goat-liver',
    name: 'Goat Liver',
    tamilName: 'ஆட்டு ஈரல்',
    category: 'Specialty Cuts',
    shortDescription:
      'Freshly harvested, glossy deep-burgundy liver cleanly trimmed for quick stir-fries and classic pepper masala.',
    unit: 'Kg',
    allowedUnits: ['Kg', 'Pieces'],
    minQty: 0.25,
    step: 0.25,
    pricePerUnit: 780, // Sample price (₹/kg) — editable
    priceByUnit: { Kg: 780, Pieces: 360 },
    image: goatLiverImg,
    featuredOnHome: true,
    tag: 'Fresh Daily',
    isPlaceholderImage: false,
  },
  {
    id: 'goat-brain',
    name: 'Goat Brain',
    tamilName: 'ஆட்டு மூளை',
    category: 'Specialty Cuts',
    shortDescription:
      'Delicate, cleanly rinsed specialty cut carefully handled for chilled freshness and traditional tawa roast.',
    unit: 'Pieces',
    allowedUnits: ['Pieces'],
    minQty: 1,
    step: 1,
    pricePerUnit: 160, // Sample price (₹/piece) — editable
    image: goatBrainImg,
    featuredOnHome: true,
    tag: 'Limited Stock',
    isPlaceholderImage: false,
  },
  {
    id: 'goat-heart',
    name: 'Goat Heart',
    tamilName: 'ஆட்டு இதயம்',
    category: 'Specialty Cuts',
    shortDescription:
      'Firm, lean muscle organ neatly cleaned and prepared — great for spiced sukka, grilling, or dry pepper fry.',
    unit: 'Pieces',
    allowedUnits: ['Pieces', 'Kg'],
    minQty: 1,
    step: 1,
    pricePerUnit: 140, // Sample price (₹/piece) — editable
    priceByUnit: { Pieces: 140, Kg: 680 },
    image: goatHeartImg,
    featuredOnHome: true,
    tag: 'Lean Specialty',
    isPlaceholderImage: false,
  },
  {
    id: 'goat-head',
    name: 'Goat Head',
    tamilName: 'ஆட்டு தலைக்கறி',
    category: 'Traditional Cuts',
    shortDescription:
      'Cleanly dressed and chopped for traditional Tamil Nadu thalai kari curry and slow-simmered bone broth.',
    unit: 'Pieces',
    allowedUnits: ['Pieces'],
    minQty: 1,
    step: 1,
    pricePerUnit: 480, // Sample price (₹/piece) — editable
    image: goatHeadImg,
    featuredOnHome: true,
    tag: 'Morning Special',
    isPlaceholderImage: true,
  },
  {
    id: 'goat-kidney',
    name: 'Goat Kidney',
    tamilName: 'ஆட்டு சிறுநீரகம் (பீப்/மட்டன் கிட்னி)',
    category: 'Specialty Cuts',
    shortDescription:
      'Freshly cleaned specialty kidney cut, carefully inspected and packed chilled for quick spiced sauté dishes.',
    unit: 'Pieces',
    allowedUnits: ['Pieces', 'Kg'],
    minQty: 1,
    step: 1,
    pricePerUnit: 95, // Sample price (₹/piece) — editable
    priceByUnit: { Pieces: 95, Kg: 650 },
    image: goatKidneyImg,
    featuredOnHome: true,
    tag: 'Specialty Cut',
    isPlaceholderImage: true,
  },
]

export const HOME_POPULAR_PRODUCTS = PRODUCTS.filter((p) => p.featuredOnHome)

export function getUnitPrice(product, unit) {
  if (!product) return 0
  if (product.priceByUnit && product.priceByUnit[unit] != null) {
    return product.priceByUnit[unit]
  }
  return product.pricePerUnit
}

export function getProductById(id) {
  return PRODUCTS.find((p) => p.id === id) || null
}
