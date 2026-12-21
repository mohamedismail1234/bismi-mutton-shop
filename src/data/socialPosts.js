import socialCutsImg from '../assets/images/social-cuts.jpg'
import socialShopImg from '../assets/images/social-shop.jpg'
import goatRibsImg from '../assets/images/goat-ribs.jpg'
import butcherPrepImg from '../assets/images/butcher-prep.jpg'
import goatLiverImg from '../assets/images/goat-liver.jpg'
import goatLegImg from '../assets/images/goat-leg.jpg'
import { SITE_CONFIG } from './siteConfig'

/**
 * Editable social media feed cards for the Home page "Follow BISMI MUTTON SHOP" section.
 * Replace images, captions, dates, and URLs with live Instagram / Facebook post links.
 */
export const SOCIAL_POSTS = [
  {
    id: 'soc-1',
    platform: 'Instagram',
    category: 'Fresh Arrival',
    image: socialCutsImg,
    date: 'Sample Post • Morning Update',
    caption:
      'Fresh morning batch is ready on the counter at Sethu Road, Anna Nagar. Tender bone-in cuts trimmed cleanly to order — book ahead for weekend pickups!',
    likes: 184,
    url: SITE_CONFIG.socialLinks.instagram,
    handle: '@bismimuttonshop',
  },
  {
    id: 'soc-2',
    platform: 'Facebook',
    category: 'Festival Offer',
    image: goatRibsImg,
    date: 'Sample Post • Festival Announcement',
    caption:
      'Planning a family biryani or festival feast in Peravurani? Pre-book your rib chops and shoulder cuts via WhatsApp to reserve your morning slot.',
    likes: 142,
    url: SITE_CONFIG.socialLinks.facebook,
    handle: 'BISMI MUTTON SHOP',
  },
  {
    id: 'soc-3',
    platform: 'Instagram',
    category: 'Hygiene Promise',
    image: butcherPrepImg,
    date: 'Sample Post • Behind the Counter',
    caption:
      'Clean stainless surfaces, fresh gloves, and custom slicing every single day. That is how we keep every parcel worthy of your family kitchen.',
    likes: 219,
    url: SITE_CONFIG.socialLinks.instagram,
    handle: '@bismimuttonshop',
  },
  {
    id: 'soc-4',
    platform: 'Facebook',
    category: 'Shop Update',
    image: socialShopImg,
    date: 'Sample Post • Store Showcase',
    caption:
      'Drop by our chilled glass display counter in Anna Nagar, Peravurani. Fresh cuts restocked daily from 6:00 AM onwards.',
    likes: 163,
    url: SITE_CONFIG.socialLinks.facebook,
    handle: 'BISMI MUTTON SHOP',
  },
  {
    id: 'soc-5',
    platform: 'Instagram',
    category: 'Specialty Cuts',
    image: goatLiverImg,
    date: 'Sample Post • Specialty Pick',
    caption:
      'Glossy, freshly inspected goat liver cleaned and ready for quick pepper masala. Limited daily quantity — call 8012222008 to check availability.',
    likes: 128,
    url: SITE_CONFIG.socialLinks.instagram,
    handle: '@bismimuttonshop',
  },
  {
    id: 'soc-6',
    platform: 'Instagram',
    category: 'Sunday Special',
    image: goatLegImg,
    date: 'Sample Post • Weekend Promotion',
    caption:
      'Sunday family lunch sorted! Reserve whole goat leg or neatly diced biryani cuts online and skip the morning rush.',
    likes: 247,
    url: SITE_CONFIG.socialLinks.instagram,
    handle: '@bismimuttonshop',
  },
]
