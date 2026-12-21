import { useEffect } from 'react'
import { SITE_CONFIG } from '../data/siteConfig'

export function useDocumentTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} | ${SITE_CONFIG.businessName}` : `${SITE_CONFIG.businessName} — ${SITE_CONFIG.tagline}`
    if (description) {
      let meta = document.querySelector('meta[name="description"]')
      if (meta) {
        meta.setAttribute('content', description)
      }
    }
  }, [title, description])
}
