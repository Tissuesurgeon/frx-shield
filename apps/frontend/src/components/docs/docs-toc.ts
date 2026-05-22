export type DocsTocItem = {
  id: string;
  label: string;
};

export const docsToc: DocsTocItem[] = [
  { id: 'abstract', label: 'Abstract' },
  { id: 'introduction', label: 'Introduction' },
  { id: 'core-concept', label: 'Core System Concept' },
  { id: 'workflow', label: 'High-Level Workflow' },
  { id: 'architecture', label: 'Core Architecture' },
  { id: 'rpc-layer', label: 'RPC Layer' },
  { id: 'smart-accounts', label: 'Smart Account Integration' },
  { id: 'security-engine', label: 'Security Analysis Engine' },
  { id: 'venice-ai', label: 'Venice AI Layer' },
  { id: 'telegram', label: 'Telegram Approval System' },
  { id: 'dashboard', label: 'Real-Time Dashboard' },
  { id: 'gasless', label: 'Gasless Execution' },
  { id: 'security-model', label: 'Security Model' },
  { id: 'deployment', label: 'Network & Deployment' },
  { id: 'roadmap', label: 'Future Expansion' },
  { id: 'conclusion', label: 'Conclusion' },
];
