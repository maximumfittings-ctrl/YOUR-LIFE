import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { cpSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
export default defineConfig(({mode}) => {
  const env = loadEnv(mode, process.cwd(), '');
  const proxy = {'/api': {target: env.API_PROXY_TARGET || 'http://127.0.0.1:3000', changeOrigin:true}};
  return {
  plugins: [react(), tailwindcss(), {name:'copy-original-assets',apply:'build',closeBundle(){const source=fileURLToPath(new URL('./src/assets',import.meta.url)); if(existsSync(source)) cpSync(source,fileURLToPath(new URL('./dist/src/assets',import.meta.url)),{recursive:true});}}],
  server: {port:5173,strictPort:true,proxy},
  preview: {port:4173,strictPort:true,proxy}
  };
});
