export const apiBaseUrl: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

if (import.meta.env.PROD && !apiBaseUrl.startsWith('https://')) {
  throw new Error('VITE_API_URL moet https:// gebruiken in productie')
}