import { Link, useMatch, useNavigate, useParams } from "react-router-dom";
import { adminSession } from "../api.js";
import Brand from "./Brand.jsx";
import { BackLink, LogoutButton, NavIcon } from "./Navigation.jsx";

function AdminNavigation({ eventName }) {
  const { id } = useParams();
  const printing = useMatch("/admin/events/:id/print");
  const eventPath = `/admin/events/${id}`;
  const pages = [
    { to: "/", title: "Home" },
    { to: "/admin", title: "Events" },
  ];
  if (id) pages.push({ to: eventPath, title: eventName || "Event details" });
  if (printing) pages.push({ title: "Print sheet" });

  const parent = pages[pages.length - 2];
  return (
    <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
      <ol className="hidden items-center gap-2 text-sm font-semibold md:flex">
        {pages.map(({ to, title }, index) => (
          <li key={to || "print"} className={index === 2 ? "min-w-0" : "shrink-0"}>
            <div className="flex items-center gap-2 text-steel">
              {index > 0 && <NavIcon name="next" />}
              {index === pages.length - 1 ? (
                <span aria-current="page" className="truncate text-ink">{title}</span>
              ) : (
                <Link to={to} className="flex min-h-11 min-w-0 items-center gap-1.5 rounded-lg hover:text-teal-dark hover:underline">
                  {index === 0 && <NavIcon name="home" />}
                  <span className="truncate">{title}</span>
                </Link>
              )}
            </div>
          </li>
        ))}
      </ol>
      <div className="flex items-center justify-between gap-1 md:hidden">
        <BackLink to={parent.to}>{printing ? "Back to event" : id ? "All events" : "Home"}</BackLink>
        {id && (
          <Link to="/" aria-label="Home" className="nav-action text-teal-dark hover:bg-teal-light">
            <NavIcon name="home" />
          </Link>
        )}
      </div>
    </nav>
  );
}

export default function AdminLayout({ children, eventName }) {
  const nav = useNavigate();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-mist bg-white/95 pt-[env(safe-area-inset-top)] shadow-sm backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-1 px-3 py-2 md:gap-5 md:px-4 md:py-3">
          <Link to="/admin" aria-label="Event Check-in dashboard" className="hidden shrink-0 items-center border-r border-mist pr-5 text-teal-dark md:flex">
            <Brand />
          </Link>
          <AdminNavigation eventName={eventName} />
          <LogoutButton onClick={() => {
            adminSession.clear();
            nav("/admin/login", { replace: true });
          }} />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-5 sm:py-8">
        {children}
      </main>
    </div>
  );
}
