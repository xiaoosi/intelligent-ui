import { build } from 'esbuild';
const common = {
  bundle: true,
  target: 'es2022',
  platform: 'browser',
  minify: true,
  legalComments: 'eof',
};
const guest = await build({
  ...common,
  entryPoints: ['src/runtime/guest.ts'],
  write: false,
  format: 'iife',
  globalName: 'guest',
});
await build({
  ...common,
  entryPoints: ['src/runtime/worker.ts'],
  outfile: 'dist/worker.js',
  format: 'esm',
  define: { GUEST_SOURCE: JSON.stringify(guest.outputFiles[0].text) },
});
await build({
  ...common,
  entryPoints: ['src/index.ts'],
  outfile: 'dist/index.js',
  format: 'esm',
  jsx: 'automatic',
  external: ['react', 'zod'],
});
