import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { watch: { ignored: ['**/src-tauri/**'] } },
  // Vitest blanks CSS imports unless included; styles.test.ts reads styles.css through ?raw.
  test: { environment: 'node', css: { include: /styles\.css/ }, include: ['src/**/*.test.{ts,tsx}'] },
});
