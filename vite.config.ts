
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  define: {
    // Injeta a chave de API do ambiente do Vercel no código compilado
    'process.env.API_KEY': JSON.stringify(process.env.API_KEY)
  },
  base: './', // Ajuda com caminhos relativos no deploy
  build: {
    outDir: 'dist',
    rollupOptions: {
      input: {
        main: './index.html',
      },
    },
  },
});
