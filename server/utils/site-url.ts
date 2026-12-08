import type { H3Event } from 'h3'

export function siteOrigin(event: H3Event) {
  const configured = useRuntimeConfig(event).public.siteUrl
  return configured ? configured.replace(/\/+$/, '') : getRequestURL(event).origin
}
