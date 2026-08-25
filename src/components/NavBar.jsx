import { NavLink } from "react-router-dom";
import { IconActivity, IconDashboard } from "./icons.jsx";

const linkClass = ({ isActive }) =>
  `flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
    isActive ? "bg-amber text-navy-deep" : "text-white/70 hover:text-white"
  }`;

export default function NavBar() {
  return (
    <header className="sticky top-0 z-20 border-b border-white/10 bg-navy-deep/95 backdrop-blur">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3">
        <NavLink to="/" className="flex items-center gap-2 font-display text-lg font-semibold text-white">
          <span className="text-amber">Pratibha</span>AI
        </NavLink>
        <nav className="flex items-center gap-1.5">
          <NavLink to="/assess" className={linkClass}>
            <IconActivity className="h-4 w-4" /> Take a test
          </NavLink>
          <NavLink to="/dashboard" className={linkClass}>
            <IconDashboard className="h-4 w-4" /> Coach dashboard
          </NavLink>
        </nav>
      </div>
    </header>
  );
}
