import { Link } from "react-router-dom";

const paths = {
  back: "M20 12H4m7-7-7 7 7 7",
  home: "M3 10 12 3l9 7v10H15v-7H9v7H3Z",
  next: "m9 6 6 6-6 6",
  logout: "M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5",
  scan: "M8 3H3v5m13-5h5v5M3 16v5h5m13-5v5h-5M3 12h18",
};

export function NavIcon({ name }) {
  return (
    <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"
      className="shrink-0" fill="none" stroke="currentColor" strokeWidth="2"
      strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  );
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
