import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    cssCodeSplit: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('/src/modules/todo/mobile/')) return 'module-todo-mobile';
          if (id.includes('/src/modules/todo/desktop/')) return 'module-todo-desktop';
          if (id.includes('/src/modules/admin/mobile/')) return 'module-admin-mobile';
          if (id.includes('/src/modules/admin/desktop/')) return 'module-admin-desktop';
        },
      },
    },
  },
});
