import { createContext, useContext, useEffect, useRef, useState } from 'react';
import { CheckCircle2, CircleAlert, Search, X } from 'lucide-react';

const Feedback = createContext(null);
export const useFeedback = () => useContext(Feedback);

export function FeedbackProvider({ children }) {
  const [message, setMessage] = useState(null);
  const [question, setQuestion] = useState(null);
  const dialog = useRef(null);
  const notify = (text, error = false) => setMessage({ text, error });
  const ask = (text, action = 'Delete') => new Promise(resolve => setQuestion({ text, action, resolve }));

  function answer(accepted) {
    dialog.current.close();
    question.resolve(accepted);
    setQuestion(null);
  }

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(null), message.error ? 6500 : 3500);
    return () => clearTimeout(timer);
  }, [message]);

  useEffect(() => {
    if (question) dialog.current.showModal();
  }, [question]);

  return (
    <Feedback.Provider value={{ notify, ask }}>
      {children}
      {message && (
        <div role={message.error ? 'alert' : 'status'} className="fixed inset-x-4 bottom-6 z-[60] mx-auto flex max-w-sm items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-sm font-medium text-white shadow-xl print:hidden">
          {message.error ? <CircleAlert className="shrink-0 text-orange-300" /> : <CheckCircle2 className="shrink-0 text-emerald-300" />}
          {message.text}
          <button className="ml-auto p-1" aria-label="Dismiss" onClick={() => setMessage(null)}><X size={18} /></button>
        </div>
      )}
      {question && (
        <dialog ref={dialog} aria-labelledby="question" className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-3xl p-6 text-ink shadow-2xl"
          onCancel={e => { e.preventDefault(); answer(false); }}>
          <CircleAlert className="mb-4 size-12 rounded-2xl bg-bad-light p-3 text-bad" />
          <h2 id="question" className="break-words text-lg font-semibold">{question.text}</h2>
          <div className="popup-actions mt-6">
            <button onClick={() => answer(false)} className="btn btn-secondary">Cancel</button>
            <button onClick={() => answer(true)} className="btn btn-danger">{question.action}</button>
          </div>
        </dialog>
      )}
    </Feedback.Provider>
  );
}

export function Dropdown({ trigger, children }) {
  const root = useRef(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (!root.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open]);
  return (
    <div ref={root} className="relative" onBlur={e => {
      if (e.relatedTarget && !e.currentTarget.contains(e.relatedTarget)) setOpen(false);
    }} onKeyDown={e => {
      if (e.key === 'Escape') { setOpen(false); root.current.firstChild.focus(); }
    }}>
      <button className="btn btn-secondary w-full" aria-expanded={open} onClick={() => setOpen(!open)}>{trigger}</button>
      {open && <div className="dropdown" onClick={() => setOpen(false)}>{children}</div>}
    </div>
  );
}

export function SearchField({ value, onChange, placeholder }) {
  return (
    <label className="relative block min-w-0 flex-1">
      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-steel" size={18} />
      <input type="search" className="input min-h-11 pl-10" aria-label={placeholder} placeholder={placeholder}
        value={value} onChange={e => onChange(e.target.value)} />
    </label>
  );
}

export function Stats({ items }) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-4">
      {items.map(([label, value, Icon, tone]) => (
        <div key={label} className="card flex flex-col justify-between gap-1 p-3 sm:p-4">
          <div className="flex items-center justify-between gap-1 text-xs font-semibold text-steel sm:text-sm">
            {label}<Icon size={17} className="shrink-0 text-teal" />
          </div>
          <p className={`text-2xl font-bold tabular-nums sm:text-3xl ${tone || ''}`}>{value}</p>
        </div>
      ))}
    </div>
  );
}

export function Loading() {
  return (
    <div role="status" className="space-y-4 motion-safe:animate-pulse">
      <span className="sr-only">Loading…</span>
      <div className="h-8 w-1/3 rounded-lg bg-mist" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[1,2,3,4].map(i => <div key={i} className="h-24 rounded-2xl bg-mist" />)}
      </div>
      <div className="h-48 rounded-2xl bg-mist" />
    </div>
  );
}
