import { BarChart3, ChevronDown } from 'lucide-react';
import { fmtTime } from '../api.js';

export function Avatar({ name }) {
  const parts = name.trim().split(/\s+/);
  const letters = parts.length > 1 ? parts[0][0] + parts.at(-1)[0] : name.slice(0, 2);
  const tones = ['bg-teal-light text-teal-dark', 'bg-sky-light text-ink-soft', 'bg-warn-light text-ink', 'bg-mist-100 text-steel-dark'];
  return <span aria-hidden="true" className={`grid size-9 shrink-0 place-items-center rounded-full text-xs font-bold uppercase ${tones[name.length % tones.length]}`}>{letters}</span>;
}

export function GuestStatus({ guest }) {
  if (!guest.admitted_count) return <span className="guest-status bg-mist-100 text-steel-dark">Pending</span>;
  const full = guest.admitted_count >= guest.capacity;
  return (
    <span className="inline-flex flex-col items-end gap-1 xl:items-start">
      <span className={`guest-status ${full ? 'bg-ok-light text-ok' : 'bg-warn-light text-ink'}`}>
        {full ? 'Arrived' : 'Partial'} · {guest.admitted_count}/{guest.capacity}
      </span>
      <span className="text-xs text-steel">{fmtTime(guest.checked_in_at)}</span>
    </span>
  );
}

export function Attendance({ guests }) {
  const groups = new Map();
  for (const guest of guests) {
    const key = guest.category?.trim() || 'Uncategorized';
    const totals = groups.get(key) || { expected: 0, arrived: 0 };
    totals.expected += Number(guest.capacity);
    totals.arrived += Number(guest.admitted_count);
    groups.set(key, totals);
  }
  if (!groups.size) return null;
  return (
    <details className="mb-2 rounded-xl border border-mist bg-white">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-3 text-sm font-semibold text-teal-dark">
        <BarChart3 size={17} />Attendance by category
        <span className="ml-auto hidden text-xs font-medium text-steel sm:block">Refreshes every 20 seconds</span>
        <ChevronDown size={16} className="ml-auto sm:ml-0" />
      </summary>
      <div className="grid gap-4 border-t border-mist p-4 sm:grid-cols-2">
        {[...groups].map(([name, { expected, arrived }]) => (
          <div key={name} className="min-w-0">
            <div className="mb-1 flex justify-between gap-2 text-sm">
              <span className="break-words font-semibold">{name}</span>
              <span className="shrink-0 text-steel">{arrived} of {expected}</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-mist-100">
              <div className="attendance-bar h-full rounded-full bg-teal" style={{ width: (expected ? arrived / expected * 100 : 0) + '%' }} />
            </div>
          </div>
        ))}
      </div>
    </details>
  );
}
