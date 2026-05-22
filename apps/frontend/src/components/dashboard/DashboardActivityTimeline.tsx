import { Activity } from 'lucide-react';

interface DashboardActivityTimelineProps {
  events: string[];
}

export function DashboardActivityTimeline({ events }: DashboardActivityTimelineProps) {
  return (
    <div className="dashboard-panel p-5">
      <div className="mb-4 flex items-center gap-2">
        <Activity className="h-4 w-4 text-accent" />
        <h3 className="text-sm font-semibold">Activity</h3>
      </div>
      {events.length === 0 ? (
        <p className="text-xs text-muted leading-relaxed">No security events yet.</p>
      ) : (
        <ul className="space-y-3">
          {events.map((event, index) => (
            <li key={`${event}-${index}`} className="flex gap-3 text-xs">
              <span className="activity-dot mt-1.5 h-2 w-2 shrink-0 rounded-full bg-accent text-accent" />
              <span className="text-muted leading-relaxed">{event}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
