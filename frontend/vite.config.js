import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
export default defineConfig({
  plugins: [react()],
  build: {
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/node_modules/recharts/')) return 'charts';
          if (id.includes('/node_modules/@firebase/ai') || id.includes('/node_modules/firebase/ai/')) return 'firebase-ai';
          if (id.includes('/node_modules/@firebase/firestore') || id.includes('/node_modules/firebase/firestore/')) return 'firebase-firestore';
          if (id.includes('/node_modules/@firebase/auth') || id.includes('/node_modules/firebase/auth/')) return 'firebase-auth';
          if (id.includes('/node_modules/react/') || id.includes('/node_modules/react-dom/')) return 'react-vendor';
        }
      }
    }
  }
});
