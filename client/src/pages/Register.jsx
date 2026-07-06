import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

const Register = () => {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", email: "", password: "", businessName: "" });
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.password.length < 6) {
      toast.error("Password must be at least 6 characters");
      return;
    }
    setLoading(true);
    try {
      await register(form.name, form.email, form.password, form.businessName);
      toast.success("Account created!");
      navigate("/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <h1 className="text-xl font-semibold">Create your account</h1>
      <p className="mt-1 text-sm text-slate-400">Start managing your business in minutes.</p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="label">Full Name</label>
          <input
            type="text"
            name="name"
            required
            className="input-field"
            placeholder="Jane Doe"
            value={form.name}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="label">Email</label>
          <input
            type="email"
            name="email"
            required
            className="input-field"
            placeholder="you@company.com"
            value={form.email}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="label">Enterprise / Business Name (optional)</label>
          <input
            type="text"
            name="businessName"
            className="input-field"
            placeholder="e.g. Lofa Enterprises Pvt Ltd"
            value={form.businessName}
            onChange={handleChange}
          />
        </div>
        <div>
          <label className="label">Password</label>
          <input
            type="password"
            name="password"
            required
            className="input-field"
            placeholder="At least 6 characters"
            value={form.password}
            onChange={handleChange}
          />
        </div>
        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading ? "Creating account..." : "Create Account"}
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

export default Register;
