import { useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const JoinTeam = () => {
  const { token } = useParams();
  const { joinTeam } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", password: "" });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      const data = await joinTeam(token, form.name, form.password);
      toast.success("Welcome to the team!");
      navigate(data.user.role === "employee" ? "/portal" : "/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "This invite link is invalid or has expired");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold">Join your team on LOFA</h1>
      <p className="mt-1 text-sm text-slate-400">Set your name and password to accept the invite.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="label">Full Name</label>
          <input
            type="text"
            required
            className="input-field"
            placeholder="Jane Doe"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            type="password"
            required
            className="input-field"
            placeholder="At least 6 characters"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Joining..." : "Join Team"}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-400">
        Already have an account?{" "}
        <Link to="/login" className="font-medium text-brand-purple hover:underline">
          Sign in
        </Link>
      </p>
    </div>
  );
};

export default JoinTeam;
