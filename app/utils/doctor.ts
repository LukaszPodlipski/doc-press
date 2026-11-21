export function doctorName(doctor: { title: string | null; firstName: string; lastName: string }) {
  const name = `${doctor.firstName} ${doctor.lastName}`
  return doctor.title ? bindTitle(doctor.title, name) : name
}
