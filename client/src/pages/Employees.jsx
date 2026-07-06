import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, X, Search } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import * as employeeService from "../services/employeeService";
import Loader from "../components/Loader";

const emptyForm = { name: "", email: "", phone: "", department: "", role: "", salary: 0, status: "active", createLogin: false, password: "" };

const Employees = () => {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchEmployees = async (searchTerm = "") => {
    setLoading(true);
    try {
      const res = await employeeService.getEmployees(searchTerm ? { search: searchTerm } : {});
      setEmployees(res.employees);
    } catch (err) {
      toast.error("Failed to load employees");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, []);

  useEffect(() => {
    const t = setTimeout(() => fetchEmployees(search), 350);
    return () => clearTimeout(t);
  }, [search]);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (emp) => {
    setEditingId(emp._id);
    setForm({
      name: emp.name,
      email: emp.email || "",
      phone: emp.phone || "",
      department: emp.department || "",
      role: emp.role || "",
      salary: emp.salary || 0,
      status: emp.status,
      createLogin: false,
      password: "",
      hasLogin: emp.hasLogin,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await employeeService.updateEmployee(editingId, form);
        toast.success("Employee updated");
      } else {
        await employeeService.createEmployee(form);
        toast.success("Employee added");
      }
      setModalOpen(false);
      fetchEmployees(search);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save employee");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this employee?")) return;
    try {
      await employeeService.deleteEmployee(id);
      toast.success("Employee deleted");
      fetchEmployees(search);
    } catch (err) {
      toast.error("Failed to delete employee");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Employees</h1>
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
            <input className="input-field pl-9 sm:w-64" placeholder="Search employees..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button onClick={openAddModal} className="btn-primary">
            <Plus size={16} /> Add Employee
          </button>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : employees.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No employees found.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-slate-400">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Department</th>
                <th className="px-5 py-3 font-medium">Role</th>
                <th className="px-5 py-3 font-medium">Salary</th>
                <th className="px-5 py-3 font-medium">Login</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map((emp) => (
                <tr key={emp._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 font-medium">
                    <Link to={`/employees/${emp._id}`} className="hover:text-brand-purple">{emp.name}</Link>
                  </td>
                  <td className="px-5 py-3.5 text-slate-400">{emp.department || "—"}</td>
                  <td className="px-5 py-3.5 text-slate-400">{emp.role || "—"}</td>
                  <td className="px-5 py-3.5 text-slate-400">${emp.salary || 0}</td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${emp.hasLogin ? "bg-blue-500/15 text-blue-400" : "bg-slate-500/15 text-slate-500"}`}>
                      {emp.hasLogin ? "Active" : "No login"}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium capitalize ${emp.status === "active" ? "bg-green-500/15 text-green-400" : "bg-slate-500/15 text-slate-400"}`}>
                      {emp.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEditModal(emp)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => handleDelete(emp._id)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400">
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card w-full max-w-lg p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editingId ? "Edit Employee" : "Add Employee"}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Name *</label>
                  <input required className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                </div>
                <div>
                  <label className="label">Email</label>
                  <input type="email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
                </div>
                <div>
                  <label className="label">Phone</label>
                  <input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
                </div>
                <div>
                  <label className="label">Department</label>
                  <input className="input-field" value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
                </div>
                <div>
                  <label className="label">Role</label>
                  <input className="input-field" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })} />
                </div>
                <div>
                  <label className="label">Salary ($)</label>
                  <input type="number" min="0" className="input-field" value={form.salary} onChange={(e) => setForm({ ...form, salary: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="label">Status</label>
                <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                </select>
              </div>

              {!editingId || !form.hasLogin ? (
                <div className="rounded-lg border border-white/10 p-4">
                  <label className="flex items-center gap-2 text-sm text-slate-300">
                    <input
                      type="checkbox"
                      checked={form.createLogin}
                      onChange={(e) => setForm({ ...form, createLogin: e.target.checked })}
                      className="h-4 w-4 accent-brand-purple"
                    />
                    Give this employee a login (self-service portal for their tasks + attendance)
                  </label>
                  {form.createLogin && (
                    <div className="mt-3 space-y-3">
                      <p className="text-xs text-slate-500">Uses the email above as their login email.</p>
                      <div>
                        <label className="label">Set Password</label>
                        <input
                          type="password"
                          required={form.createLogin}
                          className="input-field"
                          placeholder="At least 6 characters"
                          value={form.password}
                          onChange={(e) => setForm({ ...form, password: e.target.value })}
                        />
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-lg border border-white/10 p-4">
                  <p className="mb-2 text-sm text-slate-300">This employee already has a login.</p>
                  <label className="label">Reset Password (leave blank to keep current)</label>
                  <input
                    type="password"
                    className="input-field"
                    placeholder="New password, min 6 characters"
                    value={form.resetPassword || ""}
                    onChange={(e) => setForm({ ...form, resetPassword: e.target.value })}
                  />
                </div>
              )}
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Add Employee"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Employees;
