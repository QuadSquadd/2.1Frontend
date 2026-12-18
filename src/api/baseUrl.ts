export const apiBaseUrl: string = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const isLocalhost = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/.test(apiBaseUrl)

if (import.meta.env.PROD && !apiBaseUrl.startsWith('https://') && !isLocalhost) {
  throw new Error('VITE_API_URL moet https:// gebruiken (alleen localhost mag http://)')
}