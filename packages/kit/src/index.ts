import { Chart } from './Chart';
import { Choice } from './Choice';
import { Metric } from './Metric';
import { Slider } from './Slider';
import { Surface3D } from './Surface3D';
import { Table } from './Table';
import { Toggle } from './Toggle';

export { Chart, Choice, Metric, Slider, Surface3D, Table, Toggle };

/** The zero-dependency kit components, ready for `generatePrompt` and `<StreamRenderer components>`. */
export const coreComponents = [
  Slider,
  Choice,
  Toggle,
  Metric,
  Chart,
  Table,
  Surface3D,
] as const;

/** Optional markup rules to append to `generatePrompt(components).markup` when the host ships Tailwind CSS. */
export const tailwindPrompt = [
  '- Tailwind CSS is available: lay out components with utility classes on plain HTML wrappers, e.g. <div class="grid gap-3 sm:grid-cols-2">, <div class="flex flex-wrap gap-2">, <section class="rounded-xl border p-4">.',
  '- Use text utilities for prose (text-sm text-muted-foreground, font-medium, tracking-tight) and spacing (space-y-3, mt-2); prefer theme tokens over hard-coded colors.',
  '- Never put utility classes on registered components or restyle their internals; they already ship their own themed styles.',
].join('\n');
