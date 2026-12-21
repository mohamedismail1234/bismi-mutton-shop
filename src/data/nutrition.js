import goatMeatImg from '../assets/images/goat-meat.jpg'
import goatLiverImg from '../assets/images/goat-liver.jpg'
import goatHeartImg from '../assets/images/goat-heart.jpg'
import goatBrainImg from '../assets/images/goat-brain.jpg'
import goatKidneyImg from '../assets/images/goat-kidney.svg'
import goatRibsImg from '../assets/images/goat-ribs.jpg'
import goatLegImg from '../assets/images/goat-leg.jpg'
import goatHeadImg from '../assets/images/goat-head.svg'

/**
 * Educational nutritional overview for goat meat cuts and organ meats.
 *
 * All values represent approximate typical figures PER 100 GRAMS OF RAW
 * EDIBLE PORTION. Figures for muscle cuts are anchored to USDA FoodData Central
 * reference data for raw goat meat; figures for individual organ cuts and
 * bone-in/trimmed cuts are clearly labeled approximate ranges informed by
 * standard small-ruminant (goat/lamb) nutrient composition tables.
 *
 * Cooking method, added oil/spices, animal age, feed, and fat trimming all
 * change final nutritional values. This guide is strictly educational and makes
 * no medical or disease-prevention claims.
 */

export const KEY_NUTRIENTS = [
  {
    id: 'protein',
    name: 'Protein',
    unit: 'g / 100g',
    role: 'Essential macronutrient that supports muscle maintenance, tissue repair, and everyday satiety.',
    sources: 'Highest per calorie in Goat Leg, Goat Meat (Muscle), and Goat Liver.',
    highlight: 'Complete amino acid profile',
  },
  {
    id: 'iron',
    name: 'Iron',
    unit: 'mg / 100g',
    role: 'Contains heme iron, a dietary form involved in normal oxygen transport and red blood cell formation.',
    sources: 'Notably concentrated in Goat Liver and Goat Kidney; steady levels in Goat Meat and Goat Heart.',
    highlight: 'Bioavailable heme form',
  },
  {
    id: 'b12',
    name: 'Vitamin B12',
    unit: 'mcg / 100g',
    role: 'Water-soluble vitamin that contributes to normal energy metabolism and nervous system function.',
    sources: 'Present naturally in all animal-derived cuts; exceptionally concentrated in Liver and Kidney.',
    highlight: 'Naturally animal-sourced',
  },
  {
    id: 'zinc',
    name: 'Zinc',
    unit: 'mg / 100g',
    role: 'Trace mineral that plays a role in normal immune function, enzyme activity, and cell maintenance.',
    sources: 'Found in steady amounts across Goat Leg, Goat Meat, Goat Liver, and Goat Ribs.',
    highlight: 'Key trace mineral',
  },
  {
    id: 'selenium',
    name: 'Selenium',
    unit: 'mcg / 100g',
    role: 'Essential trace element that supports normal antioxidant defense enzymes and thyroid function.',
    sources: 'Abundant in Goat Kidney and Goat Liver, with moderate amounts in muscle cuts.',
    highlight: 'Supports antioxidant enzymes',
  },
  {
    id: 'b-vitamins',
    name: 'B-Vitamins & Choline',
    unit: 'Varies',
    role: 'Niacin (B3), riboflavin (B2), and choline help convert everyday food into usable cellular energy.',
    sources: 'Broadly distributed across muscle cuts, with organ meats providing higher micronutrient density.',
    highlight: 'Everyday energy support',
  },
]

export const NUTRITION_ITEMS = [
  {
    id: 'goat-meat',
    name: 'Goat Meat (Muscle)',
    category: 'Muscle Cut',
    image: goatMeatImg,
    servingBasis: 'Per 100g, raw edible portion',
    dataQuality: 'USDA Reference (approx.)',
    overview:
      'Lean, everyday red meat widely used in South Indian curries and biryanis. Naturally lower in total fat and calories than many other red meats while offering strong protein density.',
    metrics: {
      calories: '109 kcal',
      protein: '20.6 g',
      fat: '2.3 g',
      iron: '2.8 mg',
      vitaminB12: '1.1 mcg',
      zinc: '4.0 mg',
      selenium: '8.8 mcg',
    },
    proteinInfo: 'Provides roughly 20–21 g of complete protein per 100 g raw, supplying all essential amino acids.',
    fatInfo: 'Relatively lean (~2.3 g fat per 100 g raw trimmed muscle); cooking oil and coconut milk significantly increase final dish fat.',
    vitaminsAndMinerals: ['Iron (2.8 mg)', 'Zinc (4.0 mg)', 'Vitamin B12 (1.1 mcg)', 'Potassium', 'Niacin (B3)', 'Phosphorus'],
    benefits:
      'Offers substantial protein and key micronutrients like iron and zinc without excessive calories when cooked with light oil.',
    balancedDietNote:
      'Pair moderate portions with steamed rice or millet, plenty of leafy greens or vegetables, and vitamin C–rich accompaniments (like lime) as part of a varied meal.',
  },
  {
    id: 'goat-liver',
    name: 'Goat Liver',
    category: 'Organ Cut',
    image: goatLiverImg,
    servingBasis: 'Per 100g, raw edible portion',
    dataQuality: 'Approximate small-ruminant reference',
    overview:
      'One of the most micronutrient-dense culinary cuts. Commonly prepared in small portions as quick pepper fry or masala alongside staple meals.',
    metrics: {
      calories: '135 kcal',
      protein: '20.4 g',
      fat: '4.5 g',
      iron: '6.8 mg',
      vitaminB12: '70–85 mcg',
      zinc: '4.2 mg',
      selenium: '42 mcg',
    },
    proteinInfo: 'Delivers around 20 g of high-quality protein per 100 g raw, comparable to lean muscle cuts.',
    fatInfo: 'Moderate fat (~4–5 g per 100 g raw) with naturally higher dietary cholesterol and preformed vitamin A than muscle meat.',
    vitaminsAndMinerals: ['Vitamin B12 (very high)', 'Iron (~6.8 mg)', 'Vitamin A (very high)', 'Copper', 'Folate', 'Selenium', 'Zinc'],
    benefits:
      'A small serving provides a notable share of daily iron, zinc, vitamin B12, and vitamin A compared to typical cuts.',
    balancedDietNote:
      'Because liver is very rich in vitamin A and dietary cholesterol, nutrition guidelines generally recommend enjoying it occasionally in modest portions within a balanced diet.',
  },
  {
    id: 'goat-heart',
    name: 'Goat Heart',
    category: 'Organ Cut',
    image: goatHeartImg,
    servingBasis: 'Per 100g, raw edible portion',
    dataQuality: 'Approximate small-ruminant reference',
    overview:
      'Technically a hardworking muscle organ with a firm texture and rich savory flavor, popular in dry pepper fry and sukka dishes.',
    metrics: {
      calories: '122 kcal',
      protein: '16.5 g',
      fat: '5.5 g',
      iron: '4.6 mg',
      vitaminB12: '10.2 mcg',
      zinc: '1.9 mg',
      selenium: '32 mcg',
    },
    proteinInfo: 'Supplies about 16–17 g of complete protein per 100 g raw, similar to many lean meat cuts.',
    fatInfo: 'Moderate fat (~5.5 g per 100 g raw) concentrated mostly in the outer cap, which can be trimmed before cooking.',
    vitaminsAndMinerals: ['Vitamin B12 (~10.2 mcg)', 'Iron (~4.6 mg)', 'Selenium (~32 mcg)', 'Riboflavin (B2)', 'Niacin (B3)', 'Phosphorus'],
    benefits:
      'Combines steady protein content with higher iron and B-vitamin levels than standard muscle cuts while remaining relatively moderate in calories.',
    balancedDietNote:
      'Works well as a flavorful variety cut rotated occasionally alongside vegetables, lentils, and whole grains.',
  },
  {
    id: 'goat-brain',
    name: 'Goat Brain',
    category: 'Organ Cut',
    image: goatBrainImg,
    servingBasis: 'Per 100g, raw edible portion',
    dataQuality: 'Approximate small-ruminant reference',
    overview:
      'A soft, delicate traditional specialty typically enjoyed on occasion as spiced tawa roast or light gravy.',
    metrics: {
      calories: '122 kcal',
      protein: '10.4 g',
      fat: '8.6 g',
      iron: '1.8 mg',
      vitaminB12: '11.3 mcg',
      zinc: '1.2 mg',
      selenium: '9.0 mcg',
    },
    proteinInfo: 'Lower in protein (~10 g per 100 g raw) than muscle cuts, liver, or heart.',
    fatInfo: 'Higher proportion of fat (~8.6 g per 100 g raw) and significantly higher dietary cholesterol than lean goat meat.',
    vitaminsAndMinerals: ['Vitamin B12 (~11.3 mcg)', 'Phosphorus', 'Selenium (~9 mcg)', 'Choline', 'Iron (~1.8 mg)', 'Niacin (B3)'],
    benefits:
      'Contributes vitamin B12, phosphorus, and choline in a very tender, easily chewed culinary format.',
    balancedDietNote:
      'Best treated as an occasional traditional delicacy in modest portions rather than an everyday protein staple, especially for people monitoring dietary cholesterol.',
  },
  {
    id: 'goat-kidney',
    name: 'Goat Kidney',
    category: 'Organ Cut',
    image: goatKidneyImg,
    servingBasis: 'Per 100g, raw edible portion',
    dataQuality: 'Approximate small-ruminant reference',
    overview:
      'A lean, nutrient-concentrated organ cut commonly cooked quickly with black pepper, shallots, and curry leaves.',
    metrics: {
      calories: '97 kcal',
      protein: '15.7 g',
      fat: '2.9 g',
      iron: '6.4 mg',
      vitaminB12: '52 mcg',
      zinc: '2.2 mg',
      selenium: '120 mcg',
    },
    proteinInfo: 'Offers around 15–16 g of protein per 100 g raw with low overall energy density (~97 kcal).',
    fatInfo: 'Naturally lean (~2.9 g fat per 100 g raw), though it contains more dietary cholesterol than standard leg or shoulder cuts.',
    vitaminsAndMinerals: ['Selenium (~120 mcg)', 'Vitamin B12 (~52 mcg)', 'Iron (~6.4 mg)', 'Riboflavin (B2)', 'Zinc (~2.2 mg)', 'Copper'],
    benefits:
      'Provides notable concentrations of selenium, vitamin B12, and iron in a relatively low-calorie, low-fat portion.',
    balancedDietNote:
      'Enjoy occasionally in small portions paired with fiber-rich vegetables and whole-grain staples as part of a varied diet.',
  },
  {
    id: 'goat-ribs',
    name: 'Goat Ribs',
    category: 'Bone-In Cut',
    image: goatRibsImg,
    servingBasis: 'Per 100g, raw edible meat',
    dataQuality: 'Approximate bone-in trim estimate',
    overview:
      'Savory meat surrounding rib bones, favored for pepper chops, roasted starters, and rich aromatic gravies.',
    metrics: {
      calories: '175 kcal',
      protein: '18.5 g',
      fat: '11.0 g',
      iron: '2.4 mg',
      vitaminB12: '1.2 mcg',
      zinc: '3.5 mg',
      selenium: '10 mcg',
    },
    proteinInfo: 'Edible meat portion provides roughly 18–19 g of protein per 100 g raw (excluding bone weight).',
    fatInfo: 'Higher natural fat marbling (~11 g per 100 g raw edible meat) than leg or lean curry cuts, giving chops their tender richness.',
    vitaminsAndMinerals: ['Zinc (~3.5 mg)', 'Iron (~2.4 mg)', 'Vitamin B12 (~1.2 mcg)', 'Phosphorus', 'Selenium (~10 mcg)'],
    benefits:
      'Adds rich flavor and solid protein, iron, and zinc intake; slow cooking also extracts natural gelatin from the rib connective tissue.',
    balancedDietNote:
      'Because rib meat carries slightly more natural fat, balance richer chop dishes with fresh salads, steamed vegetables, and lighter grain sides.',
  },
  {
    id: 'goat-leg',
    name: 'Goat Leg',
    category: 'Muscle Cut',
    image: goatLegImg,
    servingBasis: 'Per 100g, raw edible portion',
    dataQuality: 'Approximate trimmed cut estimate',
    overview:
      'Prime lean muscle from the hindquarter — prized for both everyday healthy cooking and special-occasion slow roasts.',
    metrics: {
      calories: '118 kcal',
      protein: '21.0 g',
      fat: '3.5 g',
      iron: '2.9 mg',
      vitaminB12: '1.1 mcg',
      zinc: '4.2 mg',
      selenium: '9.5 mcg',
    },
    proteinInfo: 'One of the highest-protein cuts at roughly 21 g of complete protein per 100 g raw edible meat.',
    fatInfo: 'Naturally lean (~3.5 g fat per 100 g raw trimmed meat), making it a lighter choice for family meals.',
    vitaminsAndMinerals: ['Zinc (~4.2 mg)', 'Iron (~2.9 mg)', 'Vitamin B12 (~1.1 mcg)', 'Potassium', 'Niacin (B3)', 'Phosphorus'],
    benefits:
      'High protein-to-calorie ratio combined with everyday iron and zinc makes leg cuts versatile for active households.',
    balancedDietNote:
      'Easy to fit into weekly meal planning alongside seasonal vegetables, dals, and whole grains.',
  },
  {
    id: 'goat-head',
    name: 'Goat Head',
    category: 'Traditional Cut',
    image: goatHeadImg,
    servingBasis: 'Per 100g, raw edible portion',
    dataQuality: 'Approximate edible meat estimate',
    overview:
      'Traditional Tamil Nadu culinary cut combining tender cheek meat, tongue, and rich bone-in soup pieces favored in thalai kari and warm broths.',
    metrics: {
      calories: '180 kcal',
      protein: '16.0 g',
      fat: '12.5 g',
      iron: '2.2 mg',
      vitaminB12: '2.0 mcg',
      zinc: '2.8 mg',
      selenium: '11 mcg',
    },
    proteinInfo: 'Edible meat provides roughly 16 g of protein per 100 g raw, varying widely depending on cheek, tongue, and broth ratio.',
    fatInfo: 'Generally higher in natural fat (~12–13 g per 100 g raw edible portion) compared to trimmed leg or shoulder cuts.',
    vitaminsAndMinerals: ['Vitamin B12 (~2.0 mcg)', 'Zinc (~2.8 mg)', 'Iron (~2.2 mg)', 'Phosphorus', 'Selenium (~11 mcg)'],
    benefits:
      'Offers traditional variety with protein, minerals, and naturally occurring connective tissues that lend body to slow-simmered soups.',
    balancedDietNote:
      'Skimming excess surface fat during slow simmering and serving with fresh herbs, pepper, and vegetables helps keep traditional soup meals well balanced.',
  },
]

export const NUTRITION_DISCLAIMER =
  'Nutritional values shown on this page are approximate reference estimates per 100 g of raw edible portion (not laboratory-tested analyses of individual batches). Values for goat muscle cuts draw on USDA FoodData Central reference profiles; figures for individual organs and bone-in cuts reflect approximate small-ruminant composition data. Actual nutrient content varies with animal age, diet, fat trimming, and cooking method (frying, added oil, coconut milk, or slow simmering). This content is for general educational awareness only and is not intended as medical advice or to diagnose, treat, cure, or prevent any disease.'
