import type { Metadata } from 'next';
import { DocsLayout } from '@/components/docs/DocsLayout';
import { DocsPageContent } from '@/components/docs/DocsPageContent';

export const metadata: Metadata = {
  title: 'Documentation — FRX Shield',
  description:
    'Technical architecture and whitepaper v2.0 for the FRX Shield transaction firewall.',
};

export default function DocsPage() {
  return (
    <DocsLayout>
      <DocsPageContent />
    </DocsLayout>
  );
}
