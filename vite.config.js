export default {
  base: './',
  build: {
    outDir: 'docs',
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('lunar-typescript')) return 'calendar'
          if (id.includes('node_modules')) return 'astrolabe'
        },
      },
    },
  },
  server: {
    watch: { ignored: ['**/tmp/**', '**/docs/**'] },
    fs: {
      deny: [
        '.env',
        '.env.*',
        '*.{crt,pem}',
        '**/.git/**',
        '**/參考書籍/**',
        '**/本機資料庫/**',
        '**/*.sqlite*',
        '**/tmp/**',
        '**/*.pdf',
      ],
    },
  },
}
