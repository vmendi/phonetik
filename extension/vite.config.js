// Build the popup separately so the manifest content script stays self-contained.
export default ({ mode }) =>
  mode === 'popup'
    ? {
        publicDir: false,
        build: {
          emptyOutDir: false,
          target: 'chrome120',
          rollupOptions: {
            input: 'src/page-actions.ts',
            output: { entryFileNames: 'page-actions.js' },
          },
        },
      }
    : {
        build: {
          target: 'chrome120',
          rollupOptions: {
            input: ['src/worker.ts', 'src/reader.ts'],
            // Repeated programmatic injections must not redeclare globals.
            output: { entryFileNames: '[name].js', intro: '(() => {', outro: '})();' },
          },
        },
      }
