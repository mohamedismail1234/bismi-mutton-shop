import heroMuttonImg from '../assets/images/hero-mutton.jpg'
import shopInteriorImg from '../assets/images/shop-interior.jpg'
import butcherPrepImg from '../assets/images/butcher-prep.jpg'
import goatMeatImg from '../assets/images/goat-meat.jpg'
import goatLegImg from '../assets/images/goat-leg.jpg'
import goatShoulderImg from '../assets/images/goat-shoulder.jpg'
import goatRibsImg from '../assets/images/goat-ribs.jpg'
import goatLiverImg from '../assets/images/goat-liver.jpg'
import goatHeartImg from '../assets/images/goat-heart.jpg'
import goatBrainImg from '../assets/images/goat-brain.jpg'
import goatKidneyImg from '../assets/images/goat-kidney.svg'
import goatHeadImg from '../assets/images/goat-head.svg'
import detailMedallionsImg from '../assets/images/detail-medallions.jpg'
import detailRackImg from '../assets/images/detail-rack.jpg'
import displayCounterImg from '../assets/images/display-counter.jpg'
import craftCuttingImg from '../assets/images/craft-cutting.jpg'

export const IMAGE_KEY_MAP = {
  'hero-mutton': heroMuttonImg,
  'shop-interior': shopInteriorImg,
  'butcher-prep': butcherPrepImg,
  'goat-meat': goatMeatImg,
  'goat-leg': goatLegImg,
  'goat-shoulder': goatShoulderImg,
  'goat-ribs': goatRibsImg,
  'goat-liver': goatLiverImg,
  'goat-heart': goatHeartImg,
  'goat-brain': goatBrainImg,
  'goat-kidney': goatKidneyImg,
  'goat-head': goatHeadImg,
  'detail-medallions': detailMedallionsImg,
  'detail-rack': detailRackImg,
  'display-counter': displayCounterImg,
  'craft-cutting': craftCuttingImg,
}

export function resolveCatalogImage(item, fallbackKey = 'goat-meat') {
  const raw = String(item?.image || '').trim()
  if (raw && (raw.startsWith('data:image/') || raw.startsWith('https://') || raw.startsWith('http://'))) {
    return raw
  }
  const key = String(item?.imageKey || '').trim()
  if (key && IMAGE_KEY_MAP[key]) {
    return IMAGE_KEY_MAP[key]
  }
  if (raw && raw.startsWith('/')) {
    return raw
  }
  if (item?.id && IMAGE_KEY_MAP[item.id]) {
    return IMAGE_KEY_MAP[item.id]
  }
  return IMAGE_KEY_MAP[fallbackKey] || goatMeatImg
}

/**
 * Strips Vite-hashed bundled asset paths before sending back to MongoDB,
 * preserving custom uploaded data URLs and external http(s) URLs.
 */
export function normalizeImageForSave(image) {
  const raw = String(image || '').trim()
  if (!raw) return ''
  if (raw.startsWith('data:image/') || raw.startsWith('https://') || raw.startsWith('http://')) {
    return raw
  }
  return ''
}

export function findImageKeyForAsset(image) {
  if (!image || typeof image !== 'string') return ''
  for (const [key, value] of Object.entries(IMAGE_KEY_MAP)) {
    if (value === image) return key
  }
  return ''
}
