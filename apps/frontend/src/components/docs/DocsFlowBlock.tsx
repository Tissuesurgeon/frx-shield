export function DocsFlowBlock({
  title,
  steps,
  footnote,
}: {
  title: string;
  steps: string[];
  footnote?: string;
}) {
  return (
    <div className="docs-flow not-prose">
      <p className="docs-flow-title">{title}</p>
      <div className="mt-3 font-mono text-xs leading-relaxed">
        {steps.map((step, i) => (
          <div key={i}>
            <p className={i === steps.length - 1 ? 'py-1 font-medium text-foreground' : 'py-1 text-muted'}>
              {step}
            </p>
            {i < steps.length - 1 && <p className="py-0.5 pl-2 text-accent/70">↓</p>}
          </div>
        ))}
      </div>
      {footnote && <p className="mt-4 text-sm leading-relaxed text-muted">{footnote}</p>}
    </div>
  );
}
