// Prototype data for the landing page until articles, doctors and categories come from the API.
// All doctors are fictional and every PWZ number deliberately fails the checksum,
// so none of them can belong to a real doctor.

export interface DemoDoctor {
  id: string
  name: string
  title: string
  specializations: string[]
  pwz: string
  initials: string
  photoUrl?: string
}

export interface DemoCategory {
  slug: string
  name: string
}

export interface DemoArticle {
  slug: string
  title: string
  description: string
  category: string
  doctorId: string
  publishedAt: string
  /** Opening of the article body, shown under the featured article. */
  lead?: string
}

export const demoDoctors: DemoDoctor[] = [
  {
    id: 'anna-nowicka',
    name: 'Anna Nowicka',
    title: 'dr n. med.',
    specializations: ['kardiologia'],
    pwz: '1234567',
    initials: 'AN',
  },
  {
    id: 'piotr-zielinski',
    name: 'Piotr Zieliński',
    title: 'lek.',
    specializations: ['pediatria'],
    pwz: '2817346',
    initials: 'PZ',
  },
  {
    id: 'katarzyna-wojcik',
    name: 'Katarzyna Wójcik',
    title: 'dr hab. n. med.',
    specializations: ['dermatologia', 'wenerologia'],
    pwz: '5091283',
    initials: 'KW',
  },
  {
    id: 'tomasz-lewandowski',
    name: 'Tomasz Lewandowski',
    title: 'dr n. med.',
    specializations: ['neurologia'],
    pwz: '3462190',
    initials: 'TL',
  },
]

export const demoCategories: DemoCategory[] = [
  { slug: 'serce-i-krazenie', name: 'Serce i krążenie' },
  { slug: 'zdrowie-dziecka', name: 'Zdrowie dziecka' },
  { slug: 'skora', name: 'Skóra' },
  { slug: 'uklad-nerwowy', name: 'Układ nerwowy' },
  { slug: 'badania-laboratoryjne', name: 'Badania laboratoryjne' },
  { slug: 'zdrowie-psychiczne', name: 'Zdrowie psychiczne' },
]

export const demoArticles: DemoArticle[] = [
  {
    slug: 'jak-mierzyc-cisnienie-w-domu',
    title: 'Nadciśnienie: jak mierzyć ciśnienie w domu?',
    description: 'O jakiej porze robić pomiar, jak usiąść i jak dobrać rozmiar mankietu.',
    lead: 'W gabinecie ciśnienie często wychodzi wyższe niż zwykle, bo badanie stresuje. Dlatego lekarz prosi o zapisywanie wyników z domu. Wystarczy kilka minut rano i wieczorem, ale tylko wtedy, gdy pomiar jest wykonany dobrze.',
    category: 'serce-i-krazenie',
    doctorId: 'anna-nowicka',
    publishedAt: '2026-10-20',
  },
  {
    slug: 'znamiona-na-skorze',
    title: 'Znamiona na skórze: co powinno zaniepokoić?',
    description: 'Zmiany kształtu, koloru i wielkości, z którymi warto pokazać się dermatologowi.',
    category: 'skora',
    doctorId: 'katarzyna-wojcik',
    publishedAt: '2026-10-16',
  },
  {
    slug: 'goraczka-u-dziecka',
    title: 'Gorączka u dziecka: kiedy iść do lekarza?',
    description:
      'Objawy, które oznaczają, że dziecko powinien zbadać lekarz jeszcze tego samego dnia.',
    category: 'zdrowie-dziecka',
    doctorId: 'piotr-zielinski',
    publishedAt: '2026-10-12',
  },
  {
    slug: 'bol-glowy-kiedy-badania',
    title: 'Ból głowy: kiedy warto zrobić badania?',
    description: 'Rodzaje bólu głowy, które wymagają konsultacji z neurologiem.',
    category: 'uklad-nerwowy',
    doctorId: 'tomasz-lewandowski',
    publishedAt: '2026-10-08',
  },
]

export function findDoctor(id: string) {
  return demoDoctors.find((doctor) => doctor.id === id)
}

export function findCategory(slug: string) {
  return demoCategories.find((category) => category.slug === slug)
}
