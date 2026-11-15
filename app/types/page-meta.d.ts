import type { Role } from '#shared/utils/roles'

declare module '#app' {
  interface PageMeta {
    roles?: Role[]
  }
}
