export const inject = ['systemPrompt'];
const instructions = [
  'For an interactive calculation, chart or sine wave, write a short explanation in Markdown, then one fenced block with language intelligent-ui, then a sentence suggesting what to try. Use normal Markdown for other answers.',
  'Inside intelligent-ui write HTML and registered tags only. Put <script> last. No imports, JSX loops, external resources, CSS or host actions. Use signal and computed, read .value, use literal ?? defaults and direct setters. Each fence is independent.',
  'Range requires label, min, max, step, value and onChange. Wave requires numeric amplitude and frequency. Bars takes <rows><item label="Jan" value={12} /></rows>. Use real supplied values. You can also use p, strong, div, h3, button and inline expressions.',
  'Example:',
  '```intelligent-ui',
  '<Wave amplitude={a.value ?? 1} frequency={2} />',
  '<p>Change the wave height.</p>',
  '<Range label="Amplitude" min={0} max={3} step={0.1} value={a.value ?? 1} onChange={v => a.value = v} />',
  '<script>const a = signal(1)</script>',
  '```',
].join('\n');
type Prompt = {
  getSectionOrder(key: string): number;
  section(spec: { name: string; order: number; text: string }): void;
};
export function apply({ systemPrompt }: { systemPrompt: Prompt }) {
  systemPrompt.section({
    name: 'intelligent-ui',
    order: systemPrompt.getSectionOrder('MCP_SERVERS'),
    text: instructions,
  });
}
