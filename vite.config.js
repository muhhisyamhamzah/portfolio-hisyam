import { defineConfig } from 'vite';

// Three.js dan GSAP dipisah dari kode situs: diunduh paralel, dan tetap
// tersimpan di cache browser saat hanya kode situs yang berubah.
export default defineConfig({
  build: {
    chunkSizeWarningLimit: 600, // chunk three memang besar (Three.js utuh)
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) return 'three';
          if (id.includes('node_modules/gsap') || id.includes('node_modules/lenis')) return 'motion';
        },
      },
    },
  },
});
