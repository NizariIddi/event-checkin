import { CalendarDays, MapPin } from 'lucide-react';
import { fmtDate } from '../api.js';

export function EventHeader({ event }) {
  const percent = event.total_guests ? Math.round(event.arrived / event.total_guests * 100) : 0;
  return (
    <div className="mb-5 flex items-center gap-4">
      <div className="min-w-0 flex-1">
        <h1 className="break-words text-xl font-bold leading-tight tracking-tight sm:text-3xl">{event.name}</h1>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-steel">
          <span className="flex items-center gap-2"><CalendarDays size={15} />{fmtDate(event.event_date)}</span>
          {event.venue && <span className="flex min-w-0 items-center gap-2 break-words"><MapPin className="shrink-0" size={15} />{event.venue}</span>}
        </div>
      </div>
      <div className="relative grid size-16 shrink-0 place-items-center self-center text-teal-dark sm:size-20" role="img" aria-label={percent + '% checked in'}>
        <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" fill="none" stroke="currentColor" strokeWidth="6">
          <circle cx="40" cy="40" r="36" opacity=".25" />
          <circle cx="40" cy="40" r="36" pathLength="100" strokeDasharray="100" strokeDashoffset={100-percent} strokeLinecap="round" className="attendance-ring" />
        </svg>
        <div className="text-center"><b className="text-base sm:text-lg">{percent}%</b><span className="hidden text-[11px] sm:block">Checked in</span></div>
      </div>
    </div>
  );
}

export function EmptyList({ children }) {
  return (
    <div className="text-center text-steel">
      <svg aria-hidden="true" className="mx-auto mb-3 w-28" viewBox="0 0 120 84">
        <circle cx="60" cy="42" r="40" fill="#d6f5ed" />
        <rect x="25" y="17" width="61" height="49" rx="7" fill="#66bfb5" transform="rotate(-12 55 42)" />
        <g transform="rotate(6 65 45)">
          <rect x="37" y="21" width="60" height="49" rx="7" fill="white" stroke="#08796d" strokeWidth="2" />
          <path d="M48 34h36M48 43h24M48 52h15" stroke="#83b8b4" strokeWidth="4" strokeLinecap="round" />
        </g>
        <circle cx="89" cy="61" r="14" fill="#08796d" />
        <path d="M82 61h14m-7-7v14" stroke="white" strokeWidth="3" strokeLinecap="round" />
      </svg>
      {children}
    </div>
  );
}
