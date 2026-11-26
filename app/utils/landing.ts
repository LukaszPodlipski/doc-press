export function landingTitleSize(title: string) {
  return title.length > 60
    ? 'text-4xl sm:text-5xl lg:text-6xl'
    : 'text-[2.75rem] sm:text-6xl lg:text-7xl'
}
