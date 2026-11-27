import { useEffect } from 'react'
import type { Product } from '../types'

interface SeoOptions {
  title: string
  description?: string
  image?: string
  type?: 'website' | 'product' | 'article'
  path?: string
  jsonLd?: Record<string, unknown> | null
}

function upsertMeta(attribute: 'name' | 'property', key: string, content: string) {
  let tag = document.head.querySelector<HTMLMetaElement>(`meta[${attribute}="${key}"]`)
  if (!tag) {
    tag = document.createElement('meta')
    tag.setAttribute(attribute, key)
    document.head.appendChild(tag)
  }
  tag.setAttribute('content', content)
}

function upsertLink(rel: string, href: string) {
  let tag = document.head.querySelector<HTMLLinkElement>(`link[rel="${rel}"]`)
  if (!tag) {
    tag = document.createElement('link')
    tag.rel = rel
    document.head.appendChild(tag)
  }
  tag.href = href
}

export function useSeo({
  title,
  description,
  image,
  type = 'website',
  path,
  jsonLd,
}: SeoOptions) {
  useEffect(() => {
    const site = import.meta.env.VITE_SITE_URL?.replace(/\/$/, '') || window.location.origin
    const url = `${site}${path ?? window.location.pathname}`
    document.title = title
    if (description) {
      upsertMeta('name', 'description', description)
      upsertMeta('property', 'og:description', description)
      upsertMeta('name', 'twitter:description', description)
    }
    upsertMeta('property', 'og:title', title)
    upsertMeta('name', 'twitter:title', title)
    upsertMeta('property', 'og:type', type)
    upsertMeta('property', 'og:url', url)
    upsertMeta('name', 'twitter:card', image ? 'summary_large_image' : 'summary')
    if (image) {
      upsertMeta('property', 'og:image', image)
      upsertMeta('name', 'twitter:image', image)
    }
    upsertLink('canonical', url)

    const previous = document.getElementById('seo-jsonld')
    previous?.remove()
    if (jsonLd) {
      const script = document.createElement('script')
      script.type = 'application/ld+json'
      script.id = 'seo-jsonld'
      script.textContent = JSON.stringify(jsonLd)
      document.head.appendChild(script)
    }

    return () => {
      document.getElementById('seo-jsonld')?.remove()
    }
  }, [title, description, image, type, path, jsonLd])
}

export function productJsonLd(product: Product, siteUrl: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.images,
    sku: product.sku ?? undefined,
    brand: product.brand
      ? { '@type': 'Brand', name: product.brand }
      : { '@type': 'Brand', name: 'Co-Ercio' },
    category: product.category,
    offers: {
      '@type': 'Offer',
      url: `${siteUrl}/producto/${product.slug}`,
      priceCurrency: 'COP',
      price: product.price ?? undefined,
      availability:
        (product.quantity ?? 0) > 0
          ? 'https://schema.org/InStock'
          : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: 'JFG Suministros y SAS' },
    },
  }
}
