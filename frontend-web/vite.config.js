import { copyFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Las rutas son limpias (/pedidos, /registro…). Además de la regla Rewrite /* → /index.html
// en Render, se publica una copia de index.html como 404.html: los servidores que
// muestran esa página cuando no encuentran un archivo también abren la app.
const paginaNoEncontrada = () => ({
  name: 'copiar-404',
  apply: 'build',
  closeBundle() {
    const dist = resolve(import.meta.dirname, 'dist')
    copyFileSync(resolve(dist, 'index.html'), resolve(dist, '404.html'))
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), paginaNoEncontrada()],
})
