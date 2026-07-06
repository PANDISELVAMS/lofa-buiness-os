import { Link } from "react-router-dom";

const NotFound = () => (
  <div className="flex min-h-screen flex-col items-center justify-center bg-base-950 text-center">
    <h1 className="text-6xl font-bold text-brand-purple">404</h1>
    <p className="mt-4 text-slate-400">Page not found.</p>
    <Link to="/" className="btn-primary mt-6">Go Home</Link>
  </div>
);

export default NotFound;
