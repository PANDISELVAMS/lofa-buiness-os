import { NavLink } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  FolderKanban,
  CheckSquare,
  Briefcase,
  CalendarCheck,
  Receipt,
  Wallet,
  BarChart3,
  Sparkles,
  CalendarDays,
  FileText,
  Settings as SettingsIcon,
  LayoutGrid,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const staffNavItems = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/clients", label: "Clients", icon: Users },
  { to: "/projects", label: "Projects", icon: FolderKanban },
  { to: "/tasks", label: "Tasks", icon: CheckSquare },
  { to: "/employees", label: "Employees", icon: Briefcase },
  { to: "/attendance", label: "Attendance", icon: CalendarCheck },
  { to: "/invoices", label: "Invoices", icon: Receipt },
  { to: "/expenses", label: "Expenses", icon: Wallet },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/ai-assistant", label: "AI Assistant", icon: Sparkles },
  { to: "/calendar", label: "Calendar", icon: CalendarDays },
  { to: "/reports", label: "Reports", icon: FileText },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

const employeeNavItems = [
  { to: "/portal", label: "My Workspace", icon: LayoutGrid },
  { to: "/my-ai-assistant", label: "My AI Assistant", icon: Sparkles },
  { to: "/settings", label: "Settings", icon: SettingsIcon },
];

const Sidebar = ({ open, onClose }) => {
  const { user } = useAuth();
  const navItems = user?.role === "employee" ? employeeNavItems : staffNavItems;

  return (
    <>
      {open && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
        />
      )}

      <aside
        className={`fixed z-40 h-full w-64 shrink-0 overflow-y-auto border-r border-white/5 bg-base-900 transition-transform duration-200 lg:static lg:translate-x-0 ${
          open ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between px-5 py-5">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-purple to-brand-blue">
              <Sparkles size={16} className="text-white" />
            </div>
            <span className="text-lg font-semibold tracking-tight">LOFA</span>
          </div>
          <button onClick={onClose} className="text-slate-400 lg:hidden">
            <X size={20} />
          </button>
        </div>

        <nav className="mt-2 flex flex-col gap-1 px-3 pb-6">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink
              key={to}
              to={to}
              onClick={onClose}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? "bg-brand-purple/15 text-white shadow-glow"
                    : "text-slate-400 hover:bg-white/5 hover:text-slate-100"
                }`
              }
            >
              <Icon size={18} />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/5 p-4 text-xs text-slate-500">
          LOFA Business OS · v1.0
        </div>
      </aside>
    </>
  );
};

export default Sidebar;