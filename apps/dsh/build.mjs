import { build } from 'esbuild';
import { readFileSync, realpathSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const sdkEntry = realpathSync(
  fileURLToPath(import.meta.resolve('@xiaoosi/intelligent-ui')),
);
const worker = readFileSync(
  fileURLToPath(import.meta.resolve('@xiaoosi/intelligent-ui/worker.js')),
  'utf8',
);
const kitStyles = readFileSync(
  fileURLToPath(import.meta.resolve('@xiaoosi/intelligent-ui-kit/styles.css')),
  'utf8',
);
const base = {
  bundle: true,
  format: 'esm',
  target: 'es2022',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"production"' },
};
const frame = await build({
  ...base,
  entryPoints: ['src/frame.tsx'],
  minify: true,
  write: false,
  plugins: [
    {
      name: 'iframe-worker',
      setup(builder) {
        builder.onLoad({ filter: /dist\/index\.js$/ }, ({ path }) => {
          if (realpathSync(path) !== sdkEntry) return;
          const code = readFileSync(path, 'utf8');
          // The opaque-origin frame cannot fetch a module Worker from the host.
          const url =
            'new Worker(new URL("./worker.js",import.meta.url),{type:"module"})';
          if (!code.includes(url))
            throw Error('Check the SDK worker URL before upgrading');
          return {
            contents:
              'const localWorker=URL.createObjectURL(new Blob([' +
              JSON.stringify(
                worker.replaceAll('import.meta.url', 'self.location.href'),
              ) +
              '],{type:"text/javascript"}));' +
              code.replace(url, 'new Worker(localWorker)'),
          };
        });
      },
    },
  ],
});
const html = `<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline' 'wasm-unsafe-eval'; worker-src blob:; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
<style>html,body{margin:0;overflow-x:hidden;color-scheme:light dark;font:15px/1.55 system-ui;overflow-wrap:anywhere}#root{box-sizing:border-box;padding:16px;border:1px solid #9995;border-radius:12px;display:grid;gap:12px}button{padding:6px 12px;border-radius:8px;border:1px solid #9996;background:transparent;color:inherit;cursor:pointer}
${kitStyles}
</style><div id="root" class="iui-kit"></div>
<script type="module">${frame.outputFiles[0].text.replace(/<(!--|\/?script)/gi, '\\u003c$1')}</script>`;
await build({
  ...base,
  entryPoints: ['src/index.ts'],
  outdir: 'dist',
});
await build({
  ...base,
  format: 'cjs',
  entryPoints: ['src/client.tsx'],
  banner: {
    js: 'window.__ModuleLoader__.load({id:"@xiaoosi/dsh-intelligent-ui",factory:require=>{const module={exports:{}};const exports=module.exports;',
  },
  footer: { js: 'return module.exports},meta:()=>({})});' },
  external: ['react', 'react/jsx-runtime'],
  outdir: 'dist',
  define: { ...base.define, FRAME_HTML: JSON.stringify(html) },
});
const { writeFileSync } = await import('node:fs');
const notices = [
  'react/LICENSE',
  'react-dom/LICENSE',
  'zod/LICENSE',
  'katex/LICENSE',
  '@xiaoosi/intelligent-ui/LICENSE',
  '@xiaoosi/intelligent-ui/THIRD-PARTY-NOTICES.txt',
];
writeFileSync(
  'dist/NOTICES.txt',
  notices
    .map((file) => file + '\n' + readFileSync('node_modules/' + file, 'utf8'))
    .join('\n'),
);
