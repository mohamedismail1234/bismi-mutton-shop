import { Heart, ExternalLink } from 'lucide-react'
import { motion } from 'framer-motion'
import { InstagramIcon, FacebookIcon } from './SocialIcons'

export default function SocialPost({ post, index = 0 }) {
  const isInstagram = post.platform === 'Instagram'
  const PlatformIcon = isInstagram ? InstagramIcon : FacebookIcon

  return (
    <motion.a
      href={post.url}
      target="_blank"
      rel="noopener noreferrer"
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.4, delay: Math.min(index * 0.05, 0.2) }}
      className="surface-card group flex flex-col overflow-hidden text-left"
    >
      {/* Square social media thumbnail */}
      <div className="relative aspect-square w-full overflow-hidden bg-cream-200">
        <img
          src={post.image}
          alt={post.caption}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-forest-950/70 via-transparent to-transparent opacity-80 transition-opacity group-hover:opacity-95" />

        <span className="absolute left-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-bold text-forest-900 shadow-sm">
          <PlatformIcon className="h-3.5 w-3.5 text-forest-800" />
          {post.platform}
        </span>

        <span className="absolute right-3 top-3 inline-flex h-8 w-8 items-center justify-center rounded-full bg-forest-950/70 text-cream-50 backdrop-blur-sm transition-colors group-hover:bg-gold-500 group-hover:text-forest-950">
          <ExternalLink className="h-3.5 w-3.5" />
        </span>

        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs font-medium text-cream-50">
          <span className="rounded-full bg-gold-500/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-forest-950">
            {post.category}
          </span>
          <span className="inline-flex items-center gap-1">
            <Heart className="h-3.5 w-3.5 fill-gold-400 text-gold-400" />
            {post.likes}
          </span>
        </div>
      </div>

      {/* Caption */}
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-[11px] text-ink-500">
          <span className="font-semibold text-forest-900">{post.handle}</span>
          <span>{post.date}</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-ink-700 line-clamp-3">{post.caption}</p>
        <span className="mt-auto pt-3 inline-flex items-center gap-1 text-xs font-semibold text-forest-800 group-hover:text-gold-600">
          View on {post.platform}
          <ExternalLink className="h-3 w-3" />
        </span>
      </div>
    </motion.a>
  )
}
