import { SectionHeading } from '@/components/ui/SectionHeading';

const steps = [
  { num: '01', title: 'User initiates', desc: 'Transaction signed in MetaMask Smart Account' },
  { num: '02', title: 'FRX RPC', desc: 'Routes through FRX Shield RPC infrastructure' },
  { num: '03', title: 'Risk analysis', desc: 'Deterministic checks + Venice AI interpretation' },
  { num: '04', title: 'Execution paused', desc: 'Held in pending queue — not broadcast yet' },
  { num: '05', title: 'Telegram alert', desc: 'Instant notification with Approve / Reject actions' },
  { num: '06', title: 'Outcome', desc: 'Approve → broadcast · Reject → permanently invalidated' },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="py-20 md:py-28 bg-surface-1/30">
      <div className="section-container">
        <SectionHeading
          eyebrow="Workflow"
          title="Six steps from sign to secure outcome"
          description="Every suspicious transaction follows a transparent, user-controlled approval pipeline."
        />
        <div className="mt-16 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {steps.map((step) => (
            <div key={step.num} className="glass-panel rounded-xl p-5 h-full">
              <span className="font-mono text-xs text-accent">{step.num}</span>
              <h3 className="mt-2 text-sm font-semibold">{step.title}</h3>
              <p className="mt-1 text-xs text-muted leading-relaxed">{step.desc}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
