import { build, transform } from 'esbuild';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

mkdirSync('dist', { recursive: true });

const common = {
  bundle: true,
  target: 'es2022',
  platform: 'browser',
  format: 'esm',
  jsx: 'automatic',
  minify: true,
  external: [
    'react',
    'react/jsx-runtime',
    'zod',
    '@xiaoosi/intelligent-ui',
    'katex',
    'mermaid',
  ],
};

for (const entry of ['index', 'formula', 'diagram']) {
  await build({
    ...common,
    entryPoints: [`src/${entry}.ts`],
    outfile: `dist/${entry}.js`,
  });
}

const css = await transform(readFileSync('src/styles.css', 'utf8'), {
  loader: 'css',
  minify: true,
});
writeFileSync('dist/styles.css', css.code);
