// Central editable configuration for BISMI MUTTON SHOP.
// Update phone numbers, social links, map URL, and opening hours here.

export const SITE_CONFIG = {
  businessName: 'BISMI MUTTON SHOP',
  tagline: 'Premium Mutton Daily',
  address: 'Sethu Road, Anna Nagar, Peravurani, Tamil Nadu',
  shortAddress: 'Anna Nagar, Peravurani, TN',
  phoneDisplay: '+91 80122 22008',
  phoneRaw: '8012222008',
  phoneTel: 'tel:+918012222008',
  whatsappNumber: '918012222008',
  email: 'orders@bismimuttonshop.example', // Replace with shop email when available
  currencySymbol: '₹',
  // Configurable Google Maps search link (update with exact GPS pin link when available)
  googleMapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Sethu+Road+Anna+Nagar+Peravurani+Tamil+Nadu',
  // Editable social links — replace with official BISMI handles
  socialLinks: {
    instagram: 'https://www.instagram.com/bismimuttonshop/',
    facebook: 'https://www.facebook.com/bismimuttonshop/',
    whatsapp: 'https://wa.me/918012222008',
  },
  // Editable opening hours
  openingHours: [
    { day: 'Monday – Friday', hours: '6:00 AM – 8:30 PM', note: 'Fresh morning cut ready by 6:00 AM' },
    { day: 'Saturday', hours: '6:00 AM – 9:00 PM', note: 'Extended evening hours' },
    { day: 'Sunday', hours: '5:30 AM – 2:30 PM', note: 'Peak morning demand — book early' },
  ],
}

export function buildWhatsAppUrl(message, targetNumber = SITE_CONFIG.whatsappNumber) {
  const encoded = encodeURIComponent(message)
  return `https://wa.me/${targetNumber}?text=${encoded}`
}
