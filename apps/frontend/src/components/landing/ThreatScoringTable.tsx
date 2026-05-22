import { SectionHeading } from '@/components/ui/SectionHeading';

const weights = [
  { threat: 'Infinite approval', score: '+4' },
  { threat: 'Unverified contract', score: '+3' },
  { threat: 'Behavioral anomaly', score: '+3' },
  { threat: 'Newly deployed contract', score: '+2' },
  { threat: 'Proxy contract', score: '+2' },
];

const classifications = [
  { level: 'LOW', range: '0–3', color: 'text-success' },
  { level: 'MEDIUM', range: '4–6', color: 'text-warning' },
  { level: 'HIGH', range: '7+', color: 'text-danger' },
];

export function ThreatScoringTable() {
  return (
    <section className="py-20 md:py-28">
      <div className="section-container">
        <SectionHeading
          eyebrow="Risk Scoring"
          title="Weighted threat classification"
          description="Deterministic findings combine into a score that drives threat level and recommended action."
        />
        <div className="mt-12 grid gap-8 lg:grid-cols-2">
          <div className="overflow-hidden rounded-2xl glass-panel">
            <div className="border-b border-border/60 px-6 py-3">
              <h3 className="text-sm font-semibold">Finding weights</h3>
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 text-muted">
                  <th className="px-6 py-3 font-medium">Threat</th>
                  <th className="px-6 py-3 font-medium">Score</th>
                </tr>
              </thead>
              <tbody>
                {weights.map((row) => (
                  <tr key={row.threat} className="border-b border-border/40 last:border-0">
                    <td className="px-6 py-3 text-muted">{row.threat}</td>
                    <td className="px-6 py-3 font-mono font-semibold text-accent">{row.score}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="overflow-hidden rounded-2xl glass-panel">
            <div className="border-b border-border/60 px-6 py-3">
              <h3 className="text-sm font-semibold">Threat classification</h3>
            </div>
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 text-muted">
                  <th className="px-6 py-3 font-medium">Score</th>
                  <th className="px-6 py-3 font-medium">Threat level</th>
                </tr>
              </thead>
              <tbody>
                {classifications.map((row) => (
                  <tr key={row.level} className="border-b border-border/40 last:border-0">
                    <td className="px-6 py-3 font-mono text-muted">{row.range}</td>
                    <td className={`px-6 py-3 font-semibold ${row.color}`}>{row.level}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}
