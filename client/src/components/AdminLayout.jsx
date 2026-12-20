import { Link, useNavigate } from "react-router-dom";
import { adminSession } from "../api.js";
import Brand from "./Brand.jsx";

export default function AdminLayout({ children, back }) {
  const nav = useNavigate();
  return (
    <div className="min-h-screen">
      <header className="border-b border-mist bg-white text-teal-dark print:hidden">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <Link to="/admin">
            <Brand />
          </Link>
          <button
            className="btn btn-secondary"
            onClick={() => {
              adminSession.clear();
              nav("/admin/login");
            }}
          >
            Log out
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-8">
        {back && (
          <Link
            to={back.to}
            className="mb-3 inline-block text-sm font-medium text-teal-dark hover:underline print:hidden"
          >
            ← {back.label}
          </Link>
        )}
        {children}
      </main>
    </div>
  );
}
