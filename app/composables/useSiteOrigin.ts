export function useSiteOrigin() {
  return useRuntimeConfig().public.siteUrl.replace(/\/+$/, '') || useRequestURL().origin
}

export function useAbsoluteUrl() {
  const origin = useSiteOrigin()
  return (path?: string | null) => (path ? new URL(path, `${origin}/`).href : undefined)
}
