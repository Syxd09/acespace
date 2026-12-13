/**
 * Centralized site URL configuration.
 * Set NEXT_PUBLIC_SITE_URL in Vercel Environment Variables when connecting a custom domain
 * (e.g., https://acespaces.in) so canonicals, sitemap, RSS, and JSON-LD update automatically.
 */
export const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  process.env.SITE_URL ||
  'https://acespacesindia.vercel.app'
).replace(/\/$/, '');
