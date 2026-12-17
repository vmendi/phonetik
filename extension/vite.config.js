export default {
  build: {
    target: 'chrome120',
    rollupOptions: {
      input: ['src/worker.ts', 'src/reader.ts'],
      output: { entryFileNames: '[name].js' },
    },
  },
}
