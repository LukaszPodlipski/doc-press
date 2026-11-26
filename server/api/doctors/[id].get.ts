import { getPublicDoctor } from '../../services/public.service'

export default defineEventHandler((event) => getPublicDoctor(readIdParam(event)))
