import { CalendarDays, MapPin } from 'lucide-react';
import { fmtDate } from '../api.js';

const colors = [
  ['#075854', '#199d8c'], ['#383578', '#9174cd'], ['#154674', '#3992bd'],
  ['#813b44', '#d57759'], ['#234752', '#628c6e'], ['#753461', '#bd6383'],
];

export function Cover({ event, status }) {
  const [start, end] = colors[Number(event.id) % colors.length] || colors[0];
  const date = new Date(String(event.event_date).slice(0, 10) + 'T00:00:00');
  const detail = !status;
  const percent = event.total_guests ? Math.round(event.arrived / event.total_guests * 100) : 0;
  return (
    <div className={`event-cover ${detail ? 'mb-4 gap-4 rounded-2xl p-4 sm:p-6' : 'h-28 items-start p-4'}`}
      style={{ backgroundImage: `linear-gradient(115deg, ${start}, ${end})` }}>
      <svg aria-hidden="true" viewBox="0 0 420 160" preserveAspectRatio="xMaxYMid slice" className="pointer-events-none absolute inset-0 h-full w-full">
        <circle cx="360" cy="14" r="106" fill="white" opacity=".09" />
        <circle cx="235" cy="215" r="129" fill="white" opacity=".11" />
        <g transform={event.id % 2 ? 'translate(0 160) scale(1 -1)' : ''}>
          {Array.from({ length: 15 }, (_, i) =>
            <path key={i} d={`M-30 ${115+i*5} C140 ${245-i*4} 230 ${-100+i*7} 460 ${62+i*7}`} stroke="white" strokeOpacity=".21" fill="none" />)}
        </g>
      </svg>
      {detail ? <>
        <div className="relative min-w-0 flex-1">
          <h1 className="break-words text-xl font-bold leading-tight tracking-tight sm:text-3xl">{event.name}</h1>
          <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span className="flex items-center gap-2"><CalendarDays size={15} />{fmtDate(event.event_date)}</span>
            {event.venue && <span className="flex min-w-0 items-center gap-2 break-words"><MapPin className="shrink-0" size={15} />{event.venue}</span>}
          </div>
        </div>
        <div className="relative grid size-16 shrink-0 place-items-center self-center sm:size-24" role="img" aria-label={percent + '% checked in'}>
          <svg viewBox="0 0 80 80" className="absolute inset-0 -rotate-90" fill="none" stroke="currentColor" strokeWidth="6">
            <circle cx="40" cy="40" r="36" opacity=".25" />
            <circle cx="40" cy="40" r="36" pathLength="100" strokeDasharray="100" strokeDashoffset={100-percent} strokeLinecap="round" className="attendance-ring" />
          </svg>
          <div className="text-center"><b className="text-base sm:text-xl">{percent}%</b><span className="hidden text-[11px] sm:block">Checked in</span></div>
        </div>
      </> : <>
        <time dateTime={String(event.event_date).slice(0,10)} className="relative grid w-14 rounded-xl bg-white py-2 text-center text-ink shadow-sm">
          <b className="text-xl leading-none">{date.getDate()}</b>
          <span className="mt-1 text-[11px] font-bold uppercase tracking-widest">{date.toLocaleDateString(undefined,{month:'short'})}</span>
        </time>
        <span className="relative rounded-full border border-white/30 bg-black/20 px-3 py-1 text-xs font-semibold">{status}</span>
      </>}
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
