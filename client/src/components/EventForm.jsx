import { useState } from "react";

const empty = {
  name: "",
  event_date: "",
  venue: "",
  host_name: "",
  host_phone: "",
  host_email: "",
  notes: "",
};

export default function EventForm({
  initial,
  onSubmit,
  onCancel,
  submitLabel = "Save",
}) {
  const [f, setF] = useState({
    ...empty,
    ...(initial || {}),
    event_date: String(initial?.event_date || "").slice(0, 10),
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    if (!f.name.trim()) { setError("Enter an event name."); return; }
    setBusy(true);
    setError("");
    try {
      await onSubmit({ ...f, name: f.name.trim() });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      {error && (
        <p role="alert" className="rounded-lg bg-bad-light p-2 text-sm text-bad">{error}</p>
      )}
      <div>
        <label htmlFor="event-name" className="label">Event name *</label>
        <input
          className="input"
          id="event-name" value={f.name}
          onChange={set("name")}
          required
          data-initial-focus
        />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="event-event_date" className="label">Date *</label>
          <input
            type="date"
            className="input"
            id="event-event_date" value={f.event_date}
            onChange={set("event_date")}
            required
          />
        </div>
        <div>
          <label htmlFor="event-venue" className="label">Venue</label>
          <input
            className="input"
            id="event-venue" value={f.venue || ""}
            onChange={set("venue")}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="event-host_name" className="label">Host name</label>
          <input
            className="input"
            id="event-host_name" value={f.host_name || ""}
            onChange={set("host_name")}
          />
        </div>
        <div>
          <label htmlFor="event-host_phone" className="label">Host phone</label>
          <input
            className="input"
            type="tel" id="event-host_phone" value={f.host_phone || ""}
            onChange={set("host_phone")}
          />
        </div>
      </div>
      <div>
        <label htmlFor="event-host_email" className="label">Host email</label>
        <input
          type="email"
          className="input"
          id="event-host_email" value={f.host_email || ""}
          onChange={set("host_email")}
        />
      </div>
      <div>
        <label htmlFor="event-notes" className="label">Notes</label>
        <textarea
          rows={2}
          className="input"
          id="event-notes" value={f.notes || ""}
          onChange={set("notes")}
        />
      </div>
      <div className="popup-actions">
        <button type="button" className="btn btn-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button className="btn btn-primary" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </button>
      </div>
    </form>
  );
}
