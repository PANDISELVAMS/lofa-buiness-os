import { Outlet } from "react-router-dom";
import { Sparkles } from "lucide-react";

const AuthLayout = () => {
  return (
    <div className="flex min-h-screen items-center justify-center bg-base-950 px-4">
      <div
        className="pointer-events-none fixed inset-0 opacity-40"
        style={{
          background:
            "radial-gradient(600px circle at 20% 20%, rgba(124,92,255,0.15), transparent 40%), radial-gradient(600px circle at 80% 80%, rgba(59,130,246,0.12), transparent 40%)",
        }}
      />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-purple to-brand-blue">
            <Sparkles size={20} className="text-white" />
          </div>
          <span className="text-xl font-semibold tracking-tight">LOFA Business OS</span>
        </div>
        <div className="card p-8">
          <Outlet />
        </div>
      </div>
    </div>
  );
};

export default AuthLayout;
