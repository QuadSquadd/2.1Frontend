import type { UpsertReadingProfileDtoDesiredLength as ReadingProfileDesiredLength } from '@/api/generated/bookie'

export const readingLengths = [
  { id: 'short', label: 'Kort' },
  { id: 'medium', label: 'Middellang' },
  { id: 'long', label: 'Lang' },
] as const satisfies readonly { id: ReadingProfileDesiredLength; label: string }[]
