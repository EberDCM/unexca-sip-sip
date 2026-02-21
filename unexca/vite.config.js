import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  base: '/',
  build: {
    outDir: 'dist', // Carpeta de salida (por defecto es "dist")
    assetsDir: 'assets', // Carpeta para archivos estáticos (CSS, imágenes, etc.)
    emptyOutDir: true, // Limpia la carpeta de salida antes de construir
  },
});