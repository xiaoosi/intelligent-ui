# `@xiaoosi/intelligent-ui-kit`

Curated conversational React components for [`@xiaoosi/intelligent-ui`](../../README.md) — ready for streaming AI replies, styled cleanly out of the box, and automatically aligned with Tailwind / shadcn CSS variables.

## Install

```sh
npm install @xiaoosi/intelligent-ui@alpha @xiaoosi/intelligent-ui-kit@alpha zod@^4
```

Optional peers (only install what you import):

```sh
npm install katex    # for @xiaoosi/intelligent-ui-kit/formula
npm install mermaid  # for @xiaoosi/intelligent-ui-kit/diagram
```

## Included Components (9)

- **Controls (`@xiaoosi/intelligent-ui-kit`):** `Slider`, `Choice`, `Toggle`
- **Data & Curves (`@xiaoosi/intelligent-ui-kit`):** `Metric`, `Chart` (`line` / `area` / `bar` / `scatter`, multi-series, dashed references, math origin axes, `<item>` streaming), `Table` (sortable, `<item>` streaming)
- **3D Surface (`@xiaoosi/intelligent-ui-kit`):** `Surface3D` (zero-dependency Canvas 2D interactive 3D surface plot `z = f(x, y)`)
- **Math Formulas (`@xiaoosi/intelligent-ui-kit/formula`):** `Formula` / `createFormula({ output: 'htmlAndMathml' | 'mathml' })` (KaTeX)
- **Diagrams (`@xiaoosi/intelligent-ui-kit/diagram`):** `Diagram` (Mermaid flowchart, sequence, state, ER, streaming `<lines><item>`)

## Usage

```tsx
import '@xiaoosi/intelligent-ui-kit/styles.css';
import 'katex/dist/katex.min.css'; // only if using default Formula (htmlAndMathml)

import { generatePrompt, StreamRenderer } from '@xiaoosi/intelligent-ui';
import { coreComponents, tailwindPrompt } from '@xiaoosi/intelligent-ui-kit';
import { Formula } from '@xiaoosi/intelligent-ui-kit/formula';
import { Diagram } from '@xiaoosi/intelligent-ui-kit/diagram';

const components = [...coreComponents, Formula, Diagram];

const p = generatePrompt(components);
export const systemPrompt = [
  p.markup,
  tailwindPrompt, // optional: include if your app ships Tailwind CSS
  p.arrays,
  p.reactivity,
  p.example,
  p.components,
  p.actions,
]
  .filter(Boolean)
  .join('\n\n');

export function Reply({ text }: { text: string }) {
  return <StreamRenderer content={text} components={components} />;
}
```
