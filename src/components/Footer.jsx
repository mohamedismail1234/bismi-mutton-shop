import { Link } from 'react-router-dom'
import { MapPin, Phone, Clock, MessageCircle, ArrowUpRight } from 'lucide-react'
import { InstagramIcon, FacebookIcon } from './SocialIcons'
import BrandLogo from './BrandLogo'
import { SITE_CONFIG, buildWhatsAppUrl } from '../data/siteConfig'

const CURRENT_YEAR = new Date().getFullYear()

const QUICK_LINKS = [
  { label: 'Home', to: '/' },
  { label: 'About Us', to: '/about' },
  { label: 'Photo Gallery', to: '/gallery' },
  { label: 'Nutrition Guide', to: '/nutrition' },
  { label: 'Contact Us', to: '/contact' },
  { label: 'Book Fresh Mutton', to: '/booking' },
]

export default function Footer() {
  const year = CURRENT_YEAR
  const whatsappLink = buildWhatsAppUrl(
    `Hello ${SITE_CONFIG.businessName}, I would like to inquire about today's fresh mutton availability.`
  )

  return (
    <footer className="bg-forest-950 text-cream-100">
      <div className="container-bismi py-14 lg:py-16">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand Column */}
          <div className="lg:col-span-1">
            <BrandLogo variant="light" size="lg" />
            <p className="mt-5 text-sm leading-relaxed text-cream-100/75">
              Trusted neighborhood butcher in Peravurani offering freshly sourced, hygienically cut
              goat meat and traditional specialty cuts every single day.
            </p>
            <div className="mt-6 flex items-center gap-3">
              <a
                href={SITE_CONFIG.socialLinks.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow BISMI MUTTON SHOP on Instagram"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold-500/30 bg-forest-900 text-gold-400 transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-forest-950"
              >
                <InstagramIcon className="h-4 w-4" />
              </a>
              <a
                href={SITE_CONFIG.socialLinks.facebook}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Follow BISMI MUTTON SHOP on Facebook"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold-500/30 bg-forest-900 text-gold-400 transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-forest-950"
              >
                <FacebookIcon className="h-4 w-4" />
              </a>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Message BISMI MUTTON SHOP on WhatsApp"
                className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-gold-500/30 bg-forest-900 text-gold-400 transition-colors hover:border-gold-400 hover:bg-gold-500 hover:text-forest-950"
              >
                <MessageCircle className="h-4 w-4" />
              </a>
            </div>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="font-serif text-xl font-semibold text-cream-50">Quick Links</h3>
            <ul className="mt-4 space-y-2.5">
              {QUICK_LINKS.map((link) => (
                <li key={link.to}>
                  <Link
                    to={link.to}
                    className="group inline-flex items-center gap-1.5 text-sm text-cream-100/75 transition-colors hover:text-gold-400"
                  >
                    <span>{link.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5 opacity-0 -translate-x-1 transition-all group-hover:opacity-100 group-hover:translate-x-0" />
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* Contact Info */}
          <div>
            <h3 className="font-serif text-xl font-semibold text-cream-50">Visit &amp; Contact</h3>
            <ul className="mt-4 space-y-4 text-sm text-cream-100/80">
              <li className="flex items-start gap-3">
                <MapPin className="h-4 w-4 shrink-0 mt-1 text-gold-400" />
                <span>
                  <strong className="block text-cream-50 font-medium">{SITE_CONFIG.businessName}</strong>
                  {SITE_CONFIG.address}
                </span>
              </li>
              <li className="flex items-center gap-3">
                <Phone className="h-4 w-4 shrink-0 text-gold-400" />
                <a
                  href={SITE_CONFIG.phoneTel}
                  className="font-semibold text-cream-50 transition-colors hover:text-gold-400"
                >
                  {SITE_CONFIG.phoneDisplay}
                </a>
              </li>
              <li className="flex items-start gap-3">
                <Clock className="h-4 w-4 shrink-0 mt-1 text-gold-400" />
                <div>
                  <p>Mon – Fri: 6:00 AM – 8:30 PM</p>
                  <p>Sat: 6:00 AM – 9:00 PM</p>
                  <p>Sun: 5:30 AM – 2:30 PM</p>
                </div>
              </li>
            </ul>
          </div>

          {/* Direct WhatsApp Booking */}
          <div>
            <h3 className="font-serif text-xl font-semibold text-cream-50">Book Early</h3>
            <p className="mt-4 text-sm leading-relaxed text-cream-100/75">
              Reserve your fresh morning cuts ahead of weekends and festivals. Pay conveniently in
              store at pickup.
            </p>
            <div className="mt-5 flex flex-col gap-2.5">
              <Link to="/booking" className="btn-gold w-full">
                Book Fresh Mutton
              </Link>
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-outline-light w-full"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp Order
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar */}
      <div className="border-t border-cream-100/10">
        <div className="container-bismi flex flex-col items-center justify-between gap-3 py-5 text-xs text-cream-100/60 sm:flex-row">
          <p>
            &copy; {year} {SITE_CONFIG.businessName}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <p>Sethu Road, Anna Nagar, Peravurani, Tamil Nadu</p>
            <Link
              to="/admin"
              className="text-cream-100/45 underline-offset-4 transition-colors hover:text-gold-400 hover:underline"
            >
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  )
}
