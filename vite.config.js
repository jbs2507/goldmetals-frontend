import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

// Carpeta de este archivo (web). Se calcula así para que funcione igual en Windows, Mac y Linux.
const raiz = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // Se fija la raíz para que el alias no dependa de desde qué carpeta se ejecute "npm run dev".
  root: raiz,
  plugins: [react()],
  resolve: {
    // Alias "@" = carpeta src. Permite importar así: import X from '@/shared/components/Modal.jsx'
    alias: [{ find: /^@\//, replacement: path.resolve(raiz, 'src') + '/' }],
  },
  // Puerto fijo: el enlace del correo y el CORS del backend apuntan a 5173. Si estuviera ocupado, Vite avisa en vez de abrir otro puerto.
  server: { port: 5173, strictPort: true },
  // react-router usa "cookie" y "set-cookie-parser" (CommonJS). Se fuerza su pre-empaquetado
  // para que el navegador no los cargue crudos (errores: "does not provide an export named
  // 'parse'" / "'splitCookiesString'").
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-dom/client',
      'react-router-dom',
      'react-router',
      'cookie',
      'set-cookie-parser',
    ],
  },
})
