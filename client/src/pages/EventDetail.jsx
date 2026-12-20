import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { api, downloadFile, fmtDate, fmtTime } from '../api.js';
import TemplateModal from '../components/TemplateModal.jsx';
import CardModal from '../components/CardModal.jsx';
import AdminLayout from '../components/AdminLayout.jsx';
import Modal from '../components/Modal.jsx';
import EventForm from '../components/EventForm.jsx';
import CopyField from '../components/CopyField.jsx';

import { KeyRound, FileCheck, UserPlus, CalendarDays, MapPin, Users, UserCheck, Clock, Ticket, ScanLine, Settings, Pencil, Trash2, Plus, ChevronDown, Printer, FileDown, QrCode } from 'lucide-react';
import { Dropdown, Loading, SearchField, Stats, useFeedback } from '../components/UI.jsx';

const sections = [['guests', 'Guests', Users], ['access', 'Scanner access', ScanLine], ['cards', 'Cards', Ticket], ['settings', 'Settings', Settings]];

function GuestModal({ guest, onSave, onClose }) {
  const [f, setF] = useState({ full_name: '', phone: '', category: '', table_no: '', card_type: 'single', ...(guest || {}) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    if (!f.full_name.trim()) { setError('Enter the guest’s full name.'); return; }
    setBusy(true); setError('');
    try { await onSave({ ...f, full_name: f.full_name.trim() }); } catch (err) { setError(err.message); setBusy(false); }
  };
  return (
    <Modal icon={guest ? Pencil : UserPlus} title={guest ? 'Edit guest' : 'Add guest'} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="rounded-lg bg-bad-light p-2 text-sm text-bad">{error}</p>}
        <div><label htmlFor="guest-full_name" className="label">Full name *</label><input id="guest-full_name" className="input" value={f.full_name} onChange={set('full_name')} required data-initial-focus /></div>
        <div>
          <label className="label">Card type</label>
          <div className="grid grid-cols-2 gap-2">
            {[['single', 'Single', '1 person'], ['double', 'Double', 'Up to 2 people']].map(([v, title, sub]) => (
              <button type="button" key={v} aria-pressed={f.card_type === v} onClick={() => setF({ ...f, card_type: v })}
                className={`rounded-xl border-2 p-3 text-left transition ${f.card_type === v ? 'border-teal bg-teal-light' : 'border-mist-300 bg-white hover:bg-mist-50'}`}>
                <span className="block font-semibold">{title}</span><span className="text-xs text-steel">{sub}</span>
              </button>
            ))}
          </div>
        </div>
        <div><label htmlFor="guest-phone" className="label">Phone number</label><input id="guest-phone" className="input" inputMode="tel" value={f.phone || ''} onChange={set('phone')} /></div>
        <div className="grid grid-cols-2 gap-3">
          <div><label htmlFor="guest-category" className="label">Category</label><input id="guest-category" className="input" placeholder="VIP, Family…" value={f.category || ''} onChange={set('category')} /></div>
          <div><label htmlFor="guest-table_no" className="label">Table</label><input id="guest-table_no" className="input" value={f.table_no || ''} onChange={set('table_no')} /></div>
        </div>
        {!guest && <p className="text-xs text-steel">A unique ID and QR code are created automatically when you save.</p>}
        <div className="popup-actions">
          <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy}>{busy ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Modal>
  );
}

export default function EventDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const { notify, ask } = useFeedback();
  const [params, setParams] = useSearchParams();
  const tab = sections.find(([key]) => key === params.get('tab'))?.[0] || 'guests';
  const fileRef = useRef(null);
  const [event, setEvent] = useState(null);
  const [guests, setGuests] = useState([]);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [selectedIds, setSelectedIds] = useState([]);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null); // {type, ...}
  const [newPin, setNewPin] = useState(null);
  const [importResult, setImportResult] = useState(null);
  const [busy, setBusy] = useState('');

  const load = async () => {
    try {
      const [e, g] = await Promise.all([api.get(`/admin/events/${id}`, 'admin'), api.get(`/admin/events/${id}/guests`, 'admin')]);
      setEvent(e); setGuests(g);
    } catch (err) { setError(err.message); }
  };
  useEffect(() => { load(); const t = setInterval(load, 20000); return () => clearInterval(t); }, [id]);

  const shown = useMemo(() => {
    const q = search.trim().toLowerCase();
    return guests.filter((g) => {
      if (filter === 'arrived' && g.admitted_count < 1) return false;
      if (filter === 'pending' && g.admitted_count > 0) return false;
      if (!q) return true;
      return [g.full_name, g.phone, g.code, g.category, g.table_no].some((v) => String(v || '').toLowerCase().includes(q));
    });
  }, [guests, search, filter]);

  const pageCount = Math.max(1, Math.ceil(shown.length / pageSize));
  const currentPage = Math.min(page, pageCount);
  const pageGuests = shown.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const pageGuestIds = pageGuests.map((g) => g.id);
  const allPageSelected = pageGuestIds.length > 0 && pageGuestIds.every((guestId) => selectedIds.includes(guestId));

  useEffect(() => {
    setPage(1);
  }, [search, filter, pageSize]);

  useEffect(() => {
    const guestIds = new Set(guests.map((g) => g.id));
    setSelectedIds((current) => current.filter((guestId) => guestIds.has(guestId)));
  }, [guests]);

  const run = async (key, fn) => {
    setBusy(key);
    try {
      await fn();
      const messages = { access: 'Scanner access updated', link: 'New link created', undo: 'Check-in undone', gdel: 'Guest deleted', bulkDelete: 'Guests deleted', del: 'Event deleted', zip: 'Download started', cards: 'Download started', csv: 'Download started' };
      if (messages[key]) notify(messages[key]);
    } catch (e) { notify(e.message, true); }
    finally { setBusy(''); }
  };

  const togglePageSelection = (checked) => {
    setSelectedIds((current) => {
      const currentIds = new Set(current);
      pageGuestIds.forEach((guestId) => checked ? currentIds.add(guestId) : currentIds.delete(guestId));
      return [...currentIds];
    });
  };

  const deleteSelected = async () => {
    const count = selectedIds.length;
    if (!count || !(await ask(`Delete ${count} selected ${count === 1 ? 'guest' : 'guests'}? This cannot be undone.`))) return;
    run('bulkDelete', async () => {
      await api.del(`/admin/events/${id}/guests`, 'admin', { ids: selectedIds });
      setSelectedIds([]);
      await load();
    });
  };

  const saveGuest = async (form) => {
    if (modal.guest) await api.put(`/admin/guests/${modal.guest.id}`, form, 'admin');
    else {
      const r = await api.post(`/admin/events/${id}/guests`, form, 'admin');
      await load(); setModal({ type: 'qr', guest: r }); return;
    }
    setModal(null); notify('Guest updated'); load();
  };

  const onImport = (e) => {
    const file = e.target.files[0]; e.target.value = '';
    if (!file) return;
    run('import', async () => {
      const fd = new FormData(); fd.append('file', file);
      setImportResult(await api.upload(`/admin/events/${id}/import`, fd, 'admin')); load();
    });
  };

  const downloadTemplate = () => {
    const blob = new Blob(['full_name,phone,category,table_no,card_type\nJohn Doe,255712345678,VIP,1,double\nJane Roe,255755555555,,2,single\n'], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'guest_import_template.csv'; a.click();
  };

  if (error) return <AdminLayout eventName={event?.name}><p className="rounded-lg bg-bad-light p-3 text-bad">{error}</p></AdminLayout>;
  if (!event) return <AdminLayout><Loading /></AdminLayout>;

  const pct = event.total_guests ? Math.round((event.arrived / event.total_guests) * 100) : 0;

  const exportActions = <>
    <button disabled={!guests.length || !!busy} onClick={() => run('cards', () => downloadFile(`/admin/events/${id}/cards.zip`, 'invitation_cards.zip'))}><Ticket />Invitation cards ZIP</button>
    <button disabled={!guests.length || !!busy} onClick={() => run('zip', () => downloadFile(`/admin/events/${id}/qr.zip`, 'qr_codes.zip'))}><QrCode />QR codes ZIP</button>
    {guests.length > 0 && <Link to={`/admin/events/${id}/print`}><Printer />Print sheet</Link>}
  </>;

  return (
    <AdminLayout eventName={event?.name}>
      <div className="mb-5">
        <h1 className="break-words text-2xl font-bold tracking-tight sm:text-3xl">{event.name}</h1>
        <div className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-sm text-steel">
          <span className="flex items-center gap-2"><CalendarDays size={16} />{fmtDate(event.event_date)}</span>
          {event.venue && <span className="flex items-center gap-2"><MapPin size={16} />{event.venue}</span>}
        </div>
      </div>

      <Stats items={[
        ['Cards', event.total_cards, Ticket],
        ['Expected', event.total_guests, Users],
        ['Arrived', event.arrived, UserCheck, 'text-ok'],
        ['Remaining', event.total_guests - event.arrived, Clock, 'text-amber-700'],
      ]} />
      <div className="mb-3 flex items-center gap-3">
        <div className="h-2 flex-1 overflow-hidden rounded-full bg-mist"><div className="h-full bg-teal transition-all" style={{ width: pct + '%' }} /></div>
        <span className="text-xs font-bold text-teal-dark">{pct}% checked in</span>
      </div>
      <nav aria-label="Event sections" className="mb-4 flex justify-between overflow-x-auto border-b border-mist sm:justify-start sm:gap-4">
        {sections.map(([key, label, Icon]) => (
          <button key={key} aria-current={tab === key ? 'page' : undefined}
            onClick={e => {
              setParams(key === 'guests' ? {} : { tab: key }, { replace: true });
              e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
            }}
            className={`flex min-h-12 shrink-0 items-center gap-2 border-b-2 px-1 text-[13px] font-semibold transition-colors sm:px-3 sm:text-sm ${tab === key ? 'border-teal text-teal-dark' : 'border-transparent text-steel hover:text-ink'}`}>
            <Icon size={17} className="hidden sm:block" />
            {key === 'access' ? <span>Scanner<span className="hidden sm:inline"> access</span></span> : label}
          </button>
        ))}
      </nav>

      {tab === 'settings' && <div className="tab-panel space-y-5">
        <section className="card p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-lg font-bold">Event details</h2>
            <button className="btn btn-secondary" onClick={() => setModal({ type: 'editEvent' })}><Pencil size={16} />Edit event</button>
          </div>
          <dl className="mt-5 grid gap-4 sm:grid-cols-2">
            {[['Host', event.host_name], ['Phone', event.host_phone], ['Email', event.host_email], ['Notes', event.notes]].map(([label, value]) =>
              <div key={label}><dt className="label">{label}</dt><dd className="whitespace-pre-wrap break-words text-sm text-steel">{value || '—'}</dd></div>)}
          </dl>
        </section>
        <section className="card flex flex-wrap items-center justify-between gap-4 border-bad/30 p-5">
          <div><h2 className="font-bold text-bad">Danger zone</h2><p className="mt-1 text-sm text-steel">Deleting the event permanently removes its guests and check-ins.</p></div>
          <button className="btn btn-danger" disabled={!!busy} onClick={async () => {
            if (await ask(`Delete “${event.name}” and all its guests? This cannot be undone.`, 'Delete event')) {
              run('del', async () => { await api.del(`/admin/events/${id}`, 'admin'); nav('/admin', { replace: true }); });
            }
          }}><Trash2 size={16} />Delete event</button>
        </section>
      </div>}

      {tab === 'cards' && <section className="tab-panel card space-y-4 p-5">
        <h2 className="text-lg font-bold">Invitation cards</h2>
        <p className="text-sm text-steel">Set up the invitation design, position guest names and QR codes, or print a sheet of guest IDs.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-primary" onClick={() => setModal({ type: 'template' })}><Pencil size={16} />Card template</button>
          <div className="card-actions">{exportActions}</div>
        </div>
      </section>}

      {tab === 'access' && (
      <section className="card tab-panel mb-6 p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-bold">Host / scanner access</h2>
            <p className="text-xs text-steel">
              {event.access_open ? 'Active' : event.access_active ? 'Expired' : 'Switched off'} · link expires {new Date(event.access_expires_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
            </p>
          </div>
          <button className={`btn ${event.access_active ? 'btn-secondary' : 'btn-primary'}`} disabled={!!busy} onClick={() => run('access', async () => setEvent(await api.post(`/admin/events/${id}/access`, { active: !event.access_active }, 'admin')))}>
            {event.access_active ? 'Switch access off' : 'Switch access on'}
          </button>
        </div>
        <CopyField value={event.access_url} />
        <div className="mt-3 flex flex-wrap gap-2">
          <button className="btn btn-secondary" disabled={!!busy} onClick={async () => (await ask('Create a new PIN? The old one stops working.', 'Reset PIN')) && run('pin', async () => { const r = await api.post(`/admin/events/${id}/reset-pin`, {}, 'admin'); setEvent(r.event); setNewPin(r.pin); })}>Reset PIN</button>
          <button className="btn btn-secondary" disabled={!!busy} onClick={async () => (await ask('Create a new link? The old link stops working immediately.', 'New link')) && run('link', async () => setEvent(await api.post(`/admin/events/${id}/regenerate-link`, {}, 'admin')))}>New link</button>
        </div>
      </section>
      )}
      {tab === 'guests' && <section className="card tab-panel">
        <div className="guest-toolbar sticky top-[calc(61px+env(safe-area-inset-top))] z-10 flex flex-wrap items-center justify-between gap-1 rounded-t-2xl border-b border-mist bg-white p-2 shadow-sm sm:static sm:gap-2 sm:p-4 sm:shadow-none">
          <h2 className="mr-auto hidden font-bold sm:block">Guests <span className="text-sm text-steel">{guests.length}</span></h2>
          <button className="btn btn-primary gap-1" onClick={() => setModal({ type: 'guest' })}>
            <Plus size={16} />Add guest
          </button>
          <button className="btn btn-secondary" disabled={!!busy} onClick={() => fileRef.current.click()}>{busy === 'import' ? 'Importing…' : <span>Import<span className="hidden sm:inline"> CSV</span></span>}</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={onImport} />
          <Dropdown trigger={<>{['zip','cards','csv'].includes(busy) ? 'Preparing…' : 'Export'}<ChevronDown size={16} /></>}>
            <button disabled={!guests.length || !!busy} onClick={() => run('csv', () => downloadFile(`/admin/events/${id}/export.csv`, 'guests.csv'))}><FileDown />Guest list CSV</button>
            {exportActions}
          </Dropdown>
        </div>

        <div className="flex flex-wrap items-center gap-2 border-b border-mist p-3 sm:p-4">
          <div className="w-full sm:w-72"><SearchField value={search} onChange={setSearch} placeholder="Name, phone or ID" /></div>
          {['all', 'arrived', 'pending'].map((k) => (
            <button key={k} onClick={() => setFilter(k)} className={`min-h-10 rounded-full px-2 sm:px-3 text-sm font-medium capitalize ${filter === k ? 'bg-ink text-mist-50' : 'bg-mist-100 text-steel-dark hover:bg-mist'}`}>{k === 'pending' ? 'Not arrived' : k}</button>
          ))}
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-sm text-steel">{selectedIds.length} selected</span>
              <button className="btn btn-secondary text-bad" disabled={busy === 'bulkDelete'} onClick={deleteSelected}>
                {busy === 'bulkDelete' ? 'Deleting…' : 'Delete selected'}
              </button>
              <button className="text-sm text-steel-dark hover:underline" onClick={() => setSelectedIds([])}>Clear</button>
            </div>
          )}
          <button onClick={downloadTemplate} className="ml-auto text-sm text-teal-dark hover:underline">CSV template</button>
        </div>

        <div className="overflow-x-auto">
          <table className="guest-table w-full xl:min-w-[820px] text-left text-sm">
            <thead className="bg-mist-50 text-xs uppercase tracking-wide text-steel">
              <tr>
                <th className="px-4 py-2"><label className="inline-flex items-center gap-2"><input type="checkbox" aria-label="Select all guests on this page" checked={allPageSelected} onChange={(e) => togglePageSelection(e.target.checked)} /><span className="xl:hidden">Select page</span></label></th>
                <th className="px-4 py-2">ID</th><th className="px-4 py-2">Name</th><th className="px-4 py-2">Type</th><th className="px-4 py-2">Phone</th><th className="px-4 py-2">Category</th><th className="px-4 py-2">Table</th><th className="px-4 py-2">Status</th><th className="px-4 py-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-mist">
              {pageGuests.map((g) => (
                <tr key={g.id} className="guest-row hover:bg-mist-50">
                  <td className="px-4 py-2"><input type="checkbox" aria-label={`Select ${g.full_name}`} checked={selectedIds.includes(g.id)} onChange={(e) => setSelectedIds((current) => e.target.checked ? [...new Set([...current, g.id])] : current.filter((guestId) => guestId !== g.id))} /></td>
                  <td className="px-4 py-2 font-mono font-semibold">{g.code}</td>
                  <td className="px-4 py-2 font-medium">{g.full_name}</td>
                  <td className="px-4 py-2"><span className={`rounded px-2 py-0.5 text-xs font-bold uppercase tracking-wide ${g.card_type === 'double' ? 'bg-teal-light text-teal-dark' : 'bg-mist-100 text-steel-dark'}`}>{g.card_type}</span></td>
                  <td className="px-4 py-2"><span className="block text-xs text-steel xl:hidden">Phone</span>{g.phone || "—"}</td>
                  <td className="px-4 py-2"><span className="block text-xs text-steel xl:hidden">Category</span>{g.category || "—"}</td>
                  <td className="px-4 py-2"><span className="block text-xs text-steel xl:hidden">Table</span>{g.table_no || "—"}</td>
                  <td className="px-4 py-2">
                    {g.admitted_count > 0
                      ? <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${g.admitted_count >= g.capacity ? 'bg-ok-light text-ok' : 'bg-warn-light text-ink'}`}>{g.admitted_count}/{g.capacity} in · {fmtTime(g.checked_in_at)}</span>
                      : <span className="rounded-full bg-mist-100 px-2 py-0.5 text-xs font-semibold text-steel">Pending</span>}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2 text-right">
                    <button className="px-2 text-teal-dark hover:underline" onClick={() => setModal({ type: 'qr', guest: g })}>QR</button>
                    <button className="px-2 text-teal-dark hover:underline" onClick={() => setModal({ type: 'card', guest: g })}>Card</button>
                    <button className="px-2 text-teal-dark hover:underline" onClick={() => setModal({ type: 'guest', guest: g })}>Edit</button>
                    {g.admitted_count > 0 && <button className="px-2 text-amber-700 hover:underline" onClick={async () => (await ask(`Undo check-in for ${g.full_name}?`, 'Undo')) && run('undo', async () => { await api.post(`/admin/guests/${g.id}/undo-checkin`, {}, 'admin'); load(); })}>Undo</button>}
                    <button className="px-2 text-bad hover:underline" onClick={async () => (await ask(`Delete ${g.full_name}?`, 'Delete')) && run('gdel', async () => { await api.del(`/admin/guests/${g.id}`, 'admin'); load(); })}>Delete</button>
                  </td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-steel"><Users className="mx-auto mb-3 rounded-xl bg-teal-light p-2 text-teal" size={44} />{guests.length ? 'No guests match your search.' : 'No guests yet. Add one or import a CSV.'}</td></tr>}
            </tbody>
          </table>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-mist p-4 text-sm">
          <p className="text-steel">
            {shown.length ? `Showing ${(currentPage - 1) * pageSize + 1}-${Math.min(currentPage * pageSize, shown.length)} of ${shown.length}` : 'Showing 0 guests'}
          </p>
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <label className="flex w-full items-center gap-2 text-steel-dark sm:w-auto">
              Per page
              <select className="input w-auto py-1" value={pageSize} onChange={(e) => setPageSize(Number(e.target.value))}>
                <option value={10}>10</option>
                <option value={15}>15</option>
              </select>
            </label>
            <button className="btn btn-secondary" disabled={currentPage <= 1} onClick={() => setPage(currentPage - 1)}>Previous</button>
            <span className="text-steel-dark">Page {currentPage} of {pageCount}</span>
            <button className="btn btn-secondary" disabled={currentPage >= pageCount} onClick={() => setPage(currentPage + 1)}>Next</button>
          </div>
        </div>
      </section>}

      {/* Modals */}
      {modal?.type === 'guest' && <GuestModal guest={modal.guest} onSave={saveGuest} onClose={() => setModal(null)} />}

      {modal?.type === 'template' && (
        <TemplateModal
          event={event}
          onClose={() => setModal(null)}
          onSave={async (fd) => {
            const data = await api.upload(`/admin/events/${id}/card-template`, fd, 'admin');
            setEvent(data.event); setModal(null); notify('Card template updated');
          }}
          onReset={async () => {
            const data = await api.post(`/admin/events/${id}/card-template/reset`, {}, 'admin');
            setEvent(data.event); setModal(null); notify('Card template updated');
          }}
        />
      )}

      {modal?.type === 'editEvent' && (
        <Modal icon={CalendarDays} title="Edit event" onClose={() => setModal(null)} wide>
          <EventForm initial={event} submitLabel="Save changes" onCancel={() => setModal(null)}
            onSubmit={async (f) => { setEvent(await api.put(`/admin/events/${id}`, f, 'admin')); setModal(null); notify('Event updated'); }} />
        </Modal>
      )}

      {modal?.type === 'qr' && (
        <Modal icon={QrCode} title="Invitation ID" onClose={() => setModal(null)}>
          <div className="text-center">
            <div className="mx-auto grid place-items-center rounded-2xl bg-mist-50 py-4 [&>svg]:rounded-xl [&>svg]:bg-white [&>svg]:shadow-sm"><QRCodeSVG value={modal.guest.code} size={200} marginSize={2} /></div>
            <p className="mt-3 font-mono text-3xl font-bold tracking-widest">{modal.guest.code}</p>
            <p className="mt-1 font-medium">{modal.guest.full_name}</p>
            <p className="mt-1 text-xs font-bold uppercase tracking-widest text-teal-dark">{modal.guest.card_type === 'double' ? 'Double card · admits 2' : 'Single card · admits 1'}</p>
            <p className="mt-2 text-xs text-steel">The QR contains only this ID. Print both the QR and the ID on the card.</p>
          </div>
          <div className="popup-actions mt-5">
            <button className="btn btn-secondary" onClick={() => downloadFile(`/admin/guests/${modal.guest.id}/qr.png`, `${modal.guest.code}.png`)}>Download PNG</button>
            <button className="btn btn-secondary" onClick={() => setModal({ type: 'card', guest: modal.guest })}>View card</button>
            <button className="btn btn-primary" onClick={() => setModal(null)}>Done</button>
          </div>
        </Modal>
      )}

      {modal?.type === 'card' && <CardModal guest={modal.guest} onClose={() => setModal(null)} />}

      {newPin && (
        <Modal icon={KeyRound} title="New PIN" onClose={() => setNewPin(null)}>
          <p className="mb-3 text-sm text-steel-dark">Share this PIN with the host. It is shown only once.</p>
          <CopyField value={newPin} />
          <div className="popup-actions mt-4"><button className="btn btn-primary" onClick={() => setNewPin(null)}>Done</button></div>
        </Modal>
      )}

      {importResult && (
        <Modal icon={FileCheck} title="Import finished" onClose={() => setImportResult(null)}>
          <p className="text-sm"><b className="text-ok">{importResult.imported}</b> guests imported{importResult.skipped.length ? <>, <b className="text-bad">{importResult.skipped.length}</b> skipped</> : '.'}</p>
          {importResult.skipped.length > 0 && (
            <ul className="mt-3 max-h-48 overflow-y-auto rounded-lg bg-mist-50 p-3 text-sm">
              {importResult.skipped.map((s) => <li key={s.row}>Row {s.row}: {s.reason}</li>)}
            </ul>
          )}
          <div className="popup-actions mt-4"><button className="btn btn-primary" onClick={() => setImportResult(null)}>Done</button></div>
        </Modal>
      )}
    </AdminLayout>
  );
}
