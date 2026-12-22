import { instructions } from './prompt';
export const inject = ['systemPrompt'];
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
