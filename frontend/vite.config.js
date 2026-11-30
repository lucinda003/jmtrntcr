import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Custom plugin to block sensitive files in development
const securityHeaders = () => ({
  name: 'security-headers',
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      // Block access to sensitive files
      const blockedFiles = [
        '/package.json',
        '/package-lock.json',
        '/composer.json',
        '/composer.lock',
        '/.env',
        '/.env.local',
        '/.env.production',
        '/.git',
        '/.gitignore',
        '/vite.config.js',
        '/tsconfig.json',
        '/jsconfig.json',
        '/.htaccess',
        '/nginx.conf',
        '/README.md',
        '/CHANGELOG.md',
      ];
      
      // Check if requested file should be blocked
      if (blockedFiles.some(file => req.url.startsWith(file))) {
        res.statusCode = 403;
        res.setHeader('Content-Type', 'text/plain');
        res.end('403 Forbidden');
        return;
      }
      
      next();
    });
  }
});

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    securityHeaders()
  ],
  
  build: {
    // Output directory
    outDir: 'dist',
    
    // Generate sourcemaps for debugging (disable in production for security)
    sourcemap: false,
    
    // Optimize bundle - use default minifier
    minify: true,
    
    // Manual chunks for better caching
    rollupOptions: {
      output: {
        manualChunks: (id) => {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router')) {
              return 'vendor-react';
            }
            if (id.includes('axios')) {
              return 'vendor-axios';
            }
          }
        },
      },
    },
    
    // Chunk size warning limit
    chunkSizeWarningLimit: 1000,
  },
  
  server: {
    proxy: {
      '/api': 'http://127.0.0.1:8000',
    },
  },
  
  preview: {
    // Security headers removed for production deployment
  },
})
