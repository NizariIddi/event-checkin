import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { adminSession, scannerSession } from "../api.js";
import { NavIcon } from "../components/Navigation.jsx";
import Brand from "../components/Brand.jsx";

function Ticket() {
  return (
    <svg aria-hidden="true" className="mx-auto mb-4 w-60 max-w-full" viewBox="0 0 240 144">
      <circle cx="120" cy="72" r="71" fill="#effbf7" />
      <circle cx="120" cy="72" r="56" fill="#d3f5e9" />
      <path d="M29 76l-9-3m178-40 7-9M60 22l4 7m142 66 10 3" stroke="#34b99a" strokeWidth="4" strokeLinecap="round" />
      <path d="M30 39h12m-6-6v12m172 15h14m-7-7v14M69 123h8m-4-4v8" stroke="#eaa440" strokeWidth="3" strokeLinecap="round" />
      <g transform="rotate(-12 120 72)">
        <path fill="#18394a" d="M62 35h116q10 0 10 10v19a8 8 0 0 0 0 16v19q0 10-10 10H62q-10 0-10-10V80a8 8 0 0 0 0-16V45q0-10 10-10" />
        <path d="M142 36v72" stroke="#90b3c0" strokeDasharray="4 4" />
        <path d="M155 51v42m5-42v42m9-42v42m6-42v42" stroke="white" strokeWidth="2" />
        <path d="M164 51v42" stroke="white" strokeWidth="4" />
        <circle cx="98" cy="72" r="23" fill="#58e1b8" />
        <path d="m87 72 7 7 15-15" fill="none" stroke="#123644" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

export default function Landing() {
  const navigate = useNavigate();
  const admin = adminSession.get();
  const scanner = scannerSession.get();
  const [invalid, setInvalid] = useState(false);

  function openEvent(event) {
    event.preventDefault();
    try {
      const url = new URL(event.currentTarget.elements.link.value.trim(), location.origin);
      if (url.origin === location.origin && /^\/e\/[\w-]+\/?$/.test(url.pathname)) {
        navigate(url.pathname);
        return;
      }
    } catch {
      // Show the same guidance for malformed links and unrelated URLs.
    }
    setInvalid(true);
  }

  return (
    <main className="entry text-center">
      <div className="w-full max-w-md">
        <Brand className="mb-6 text-teal-dark" />
        <section className="entry-panel">
          <Ticket />
          <h1 className="text-3xl font-bold tracking-tight">Open your event</h1>
          <p className="mt-2 text-steel">Paste the link from your organiser to start checking in guests.</p>
          <form className="mt-7 text-left" onSubmit={openEvent}>
            <label className="label" htmlFor="link">Event link</label>
            <input id="link" name="link" className="input" placeholder="https://…/e/…" required inputMode="url"
              autoCapitalize="none" autoComplete="off" aria-invalid={invalid} onChange={() => setInvalid(false)} />
            {invalid && <p role="alert" className="mt-2 text-sm text-bad">Enter a valid event link for this site.</p>}
            <button className="btn btn-primary mt-4 w-full">Continue <span aria-hidden="true">→</span></button>
          </form>
        </section>
        <nav aria-label="Quick links" className="mt-4 flex flex-wrap justify-center gap-2">
          {scanner && (
            <Link to="/scan" className="nav-action bg-white text-teal-dark shadow-sm hover:bg-teal-light">
              <NavIcon name="scan" />
              Resume scanner
            </Link>
          )}
          <Link className="nav-action text-teal-dark hover:bg-white" to={admin ? "/admin" : "/admin/login"}>
            {admin ? "My events" : "Admin sign in"}
            <NavIcon name="next" />
          </Link>
        </nav>
      </div>
    </main>
  );
}
