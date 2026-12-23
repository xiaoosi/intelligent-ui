import { coreComponents } from '@xiaoosi/intelligent-ui-kit';
import { createFormula } from '@xiaoosi/intelligent-ui-kit/formula';

// Use MathML output for KaTeX so formulas render crisply inside DSH's strict
// CSP iframe without loading external font files.
export const dshComponents = [
  ...coreComponents,
  createFormula({ output: 'mathml' }),
];
