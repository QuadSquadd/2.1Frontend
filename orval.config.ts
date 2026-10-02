import { defineConfig } from 'orval'

export default defineConfig({
  bookie: {
    input: {
      target: 'http://localhost:3000/api-json',
    },
    output: {
      mode: 'single',
      target: './src/api/generated/bookie.ts',
      client: 'fetch',
      baseUrl: 'http://localhost:3000',
    },
  },
})
