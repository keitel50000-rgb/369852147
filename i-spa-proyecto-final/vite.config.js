import { defineConfig } from 'vite'
export default defineConfig({
  base: '/i-spa-proyecto-final/',
  server: { port: 5173, open: true },
  build: { outDir: 'dist' }
})
