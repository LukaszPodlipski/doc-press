import type { Role } from '#shared/utils/roles'

export function accountDeleteWarning(name: string, role: Role) {
  return role === 'doctor'
    ? `${name} straci konto, a wszystkie artykuły tego lekarza, także opublikowane, zostaną usunięte razem z historią recenzji. Tego nie da się cofnąć.`
    : `${name} straci konto na stałe. Wydane recenzje zostaną w historii artykułów jako recenzje usuniętego konta.`
}
