import { defineConfig } from 'vite';

export default defineConfig(({ command }) => ({
  base: command === 'build' && process.env.GITHUB_ACTIONS === 'true' ? '/Demo/' : '/',
  define: {
    __APP_BUILD_ID__: JSON.stringify(process.env.GITHUB_SHA?.slice(0, 8) || 'local'),
  },
  server: { host: '0.0.0.0', allowedHosts: true },
}));
