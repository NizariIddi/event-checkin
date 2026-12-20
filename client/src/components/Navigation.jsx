import { Link } from "react-router-dom";

import { ArrowLeft, ChevronRight, House, LogOut, ScanLine } from "lucide-react";

const icons = { back: ArrowLeft, home: House, next: ChevronRight, logout: LogOut, scan: ScanLine };

export function NavIcon({ name }) {
  const Icon = icons[name];
  return <Icon aria-hidden="true" className="shrink-0" size={18} />;
}

export function BackLink({ to = "/", children = "Back to home" }) {
  return (
    <Link to={to} className="nav-action bg-teal-light text-teal-dark hover:bg-teal hover:text-white">
      <NavIcon name="back" />
      {children}
    </Link>
  );
}

export function LogoutButton({ onClick }) {
  return (
    <button type="button" className="nav-action text-steel-dark hover:bg-mist-100 hover:text-ink" onClick={onClick}>
      <NavIcon name="logout" />
      Log out
    </button>
  );
}
