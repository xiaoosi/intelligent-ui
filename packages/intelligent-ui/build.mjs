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
// Vite prebundles dependencies into a cache in development. Resolve the
// worker by exported package path there, keeping the production URL relative.
for (const [entry, worker] of [
  ['index.js', './worker.js'],
  ['development.js', '@xiaoosi/intelligent-ui/worker.js'],
]) {
  await build({
    ...common,
    entryPoints: ['src/index.ts'],
    outfile: 'dist/' + entry,
    define: { WORKER_PATH: JSON.stringify(worker) },
    format: 'esm',
    jsx: 'automatic',
    external: ['react', 'zod'],
  });
}
