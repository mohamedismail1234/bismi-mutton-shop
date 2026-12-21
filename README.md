# BISMI MUTTON SHOP — Premium Fresh Mutton Website

Modern, responsive retail website for **BISMI MUTTON SHOP** (*Premium Mutton Daily*), located at Sethu Road, Anna Nagar, Peravurani, Tamil Nadu.

## Tech Stack

- **React 19** + **Vite**
- **Tailwind CSS v4** (`@tailwindcss/vite`)
- **React Router DOM** for page navigation
- **Framer Motion** for smooth subtle animations
- **React Hook Form** for Contact & Booking form validation
- **Lucide React** for icons
- **LocalStorage** for temporary booking & contact persistence

## Quick Start

```bash
npm install
npm run dev
```

Build for production:

```bash
npm run build
npm run preview
```

## Folder Structure

```text
src/
  assets/
    images/      # Generated & cropped shop/cut photography + SVG placeholders
    logo/        # BISMI emblem logo
  components/    # Header, Footer, Hero, ProductCard, SocialPost, NutritionCard,
                 # BookingForm, ContactForm, ImageLightbox, BrandLogo, ScrollToTop
  pages/         # Home, About, Gallery, Nutrition, Contact, Booking
  data/          # siteConfig.js, products.js, nutrition.js, gallery.js,
                 # socialPosts.js, testimonials.js
  services/      # bookingService.js, contactService.js (LocalStorage + API hooks)
  hooks/         # useDocumentTitle.js
  layouts/       # MainLayout.jsx
  App.jsx
  main.jsx
  index.css
```

## Easy Customization Guide

1. **Phone, Address, Hours, Maps & Social Links**: Edit `src/data/siteConfig.js`.
2. **Product Prices & Photos**: Edit `src/data/products.js` (all prices are clearly marked sample estimates). Replace `src/assets/images/goat-kidney.svg` and `src/assets/images/goat-head.svg` with real shop photos whenever available.
3. **Gallery & Social Posts**: Update `src/data/gallery.js` and `src/data/socialPosts.js` with live shop photographs, captions, and Instagram/Facebook post URLs.
4. **Customer Testimonials**: Replace the sample entries in `src/data/testimonials.js` with verified customer reviews.
5. **Backend / Email Integration**:
   - Bookings: Replace LocalStorage calls inside `src/services/bookingService.js` (`submitBookingRequest`, `getSavedBookings`) with your API endpoints.
   - Contact Inquiries: Replace LocalStorage fallback inside `src/services/contactService.js` (`submitContactInquiry`) with EmailJS, Formspree, or your backend endpoint.

## Notes

- Prices shown are **editable sample prices**; final availability and daily market rates are confirmed by the shop.
- No online payment is collected; booking requests generate a unique reference and a pre-filled WhatsApp message to `9698233028`.
- Nutrition figures are approximate reference estimates per 100 g raw edible portion (USDA / small-ruminant reference ranges) for educational awareness only.
