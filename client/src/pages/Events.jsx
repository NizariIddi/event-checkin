import { EmptyList } from '../components/EventVisuals.jsx';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api, fmtDate } from '../api.js';
import AdminLayout from '../components/AdminLayout.jsx';
import Modal from '../components/Modal.jsx';
import EventForm from '../components/EventForm.jsx';
import CopyField from '../components/CopyField.jsx';

import { CheckCircle2, Plus, CalendarClock, CalendarDays, Users, UserCheck, MapPin, ArrowUpRight } from 'lucide-react';
import { SearchField, Stats, Loading } from '../components/UI.jsx';

export default function Events() {
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('All events');
  const [events, setEvents] = useState(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(null);

  const load = () => api.get('/admin/events', 'admin').then(data => { setEvents(data); setError(''); }).catch((e) => setError(e.message));
  useEffect(() => {
    load();
    const timer = setInterval(() => { if (!document.hidden) load(); }, 20000);
    return () => clearInterval(timer);
  }, []);

  const create = async (form) => {
    const r = await api.post('/admin/events', form, 'admin');
    setCreating(false); setCreated(r); load();
  };

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  function status(e) {
    const date = new Date(String(e.event_date).slice(0, 10) + 'T00:00:00');
    return date > today ? 'Upcoming' : date < today ? 'Completed' : 'Today';
  }
  const visible = events?.filter(e =>
    (filter === 'All events' || status(e) === filter) &&
    [e.name, e.venue, e.host_name].some(v => v?.toLowerCase().includes(search.trim().toLowerCase()))
  );
  const total = key => events.reduce((sum, e) => sum + Number(e[key] || 0), 0);

  return (
    <AdminLayout>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div><h1 className="text-3xl font-bold tracking-tight">Events</h1>
          <p className="mt-1 flex items-center gap-2 text-xs text-steel"><span className="size-2 rounded-full bg-teal" />Refreshes every 20 seconds</p>
        </div>
        <button className="btn btn-primary" onClick={() => setCreating(true)}><Plus size={18} /> New event</button>
      </div>
      {error && <p role="alert" className="mb-4 rounded-lg bg-bad-light p-3 text-sm text-bad">{error}</p>}
      {!events && !error && <Loading />}
      {events && <>
        <Stats items={[
          ['Total events', events.length, CalendarDays],
          ['Upcoming', events.filter(e => status(e) === 'Upcoming').length, CalendarClock],
          ['Expected guests', total('total_guests'), Users],
          ['Checked in', total('arrived'), UserCheck, 'text-ok'],
        ]} />
        <div className="my-6 flex flex-col gap-2 sm:flex-row">
          <SearchField value={search} onChange={setSearch} placeholder="Search events, venues or hosts" />
          <select aria-label="Event status" className="input min-h-11 sm:w-44" value={filter} onChange={e => setFilter(e.target.value)}>
            {['All events', 'Upcoming', 'Today', 'Completed'].map(s => <option key={s}>{s}</option>)}
          </select>
        </div>
        {!visible.length && <div className="card p-10 text-center">
          <EmptyList />
          <h2 className="font-bold">{events.length ? 'No matching events' : 'Your first event starts here'}</h2>
          {events.length ? <button className="nav-action text-teal-dark" onClick={() => { setSearch(''); setFilter('All events'); }}>Clear filters</button>
            : <p className="mt-2 text-sm text-steel">Select New event to build a guest list and create invitations.</p>}
        </div>}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map(e => {
            const pct = e.total_guests ? Math.round(e.arrived / e.total_guests * 100) : 0;
            const state = status(e);
            return (
              <Link key={e.id} to={`/admin/events/${e.id}`} className="card event-card group flex min-w-0 flex-col gap-3 p-5 transition hover:border-teal hover:shadow-lg">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-sm text-steel"><CalendarDays size={16} />{fmtDate(e.event_date)}</span>
                  <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${state === 'Today' ? 'bg-teal-light text-teal-dark' : state === 'Upcoming' ? 'bg-sky-light text-ink-soft' : 'bg-mist-100 text-steel-dark'}`}>{state}</span>
                </div>
                <h2 className="break-words text-lg font-bold leading-tight group-hover:text-teal-dark">{e.name}</h2>
                <div className="space-y-2 text-sm text-steel">
                  {e.venue && <p className="flex items-center gap-2"><MapPin className="shrink-0" size={16} />{e.venue}</p>}
                  {e.host_name && <p>Host {e.host_name}</p>}
                </div>
                <div className="mt-auto border-t border-mist pt-3 text-xs font-medium text-steel">
                  <div className="flex justify-between"><span>{e.arrived} of {e.total_guests} checked in</span><b className="text-teal-dark">{pct}%</b></div>
                  <div className="my-2 h-1.5 overflow-hidden rounded-full bg-mist-100"><div className="h-full bg-teal attendance-bar" style={{ width: pct + '%' }} /></div>
                  <div className="flex justify-between"><span>{e.total_cards} cards</span><span className={e.access_open ? 'text-ok' : ''}>{e.access_open ? 'Link active' : 'Link closed'}</span></div>
                </div>
                <span className="flex items-center justify-between text-sm font-bold text-teal-dark">Open event <ArrowUpRight size={18} /></span>
              </Link>
            );
          })}
        </div>
      </>}

      {creating && (
        <Modal icon={CalendarDays} title="New event" onClose={() => setCreating(false)} wide>
          <EventForm onSubmit={create} onCancel={() => setCreating(false)} submitLabel="Create event" />
        </Modal>
      )}

      {created && (
        <Modal icon={CheckCircle2} title="Event created" onClose={() => setCreated(null)}>
          <p className="mb-4 text-sm text-steel-dark">Give the host this link and PIN. <b>The PIN is shown only once</b> — you can reset it later if lost.</p>
          <div className="space-y-3">
            <CopyField label="Login link" value={created.event.access_url} />
            <CopyField label="PIN" value={created.pin} />
          </div>
          <div className="popup-actions mt-5">
            <button className="btn btn-secondary" onClick={() => setCreated(null)}>Close</button>
            <Link to={`/admin/events/${created.event.id}`} className="btn btn-primary">Open event →</Link>
          </div>
        </Modal>
      )}
    </AdminLayout>
  );
}
