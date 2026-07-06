import { useEffect, useState } from "react";
import { Plus, Trash2, Pencil, X } from "lucide-react";
import toast from "react-hot-toast";
import * as expenseService from "../services/expenseService";
import Loader from "../components/Loader";

const emptyForm = { title: "", category: "General", amount: 0, date: new Date().toISOString().slice(0, 10), notes: "" };

const categoryColor = {
  General: "bg-slate-500/15 text-slate-400",
  Rent: "bg-blue-500/15 text-blue-400",
  Salaries: "bg-purple-500/15 text-purple-400",
  Marketing: "bg-amber-500/15 text-amber-400",
  Software: "bg-green-500/15 text-green-400",
  Travel: "bg-pink-500/15 text-pink-400",
  Utilities: "bg-cyan-500/15 text-cyan-400",
};

const Expenses = () => {
  const [expenses, setExpenses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchExpenses = async () => {
    setLoading(true);
    try {
      const res = await expenseService.getExpenses();
      setExpenses(res.expenses);
    } catch (err) {
      toast.error("Failed to load expenses");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchExpenses();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(emptyForm);
    setModalOpen(true);
  };

  const openEditModal = (exp) => {
    setEditingId(exp._id);
    setForm({
      title: exp.title,
      category: exp.category || "General",
      amount: exp.amount,
      date: exp.date ? exp.date.slice(0, 10) : "",
      notes: exp.notes || "",
    });
    setModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      if (editingId) {
        await expenseService.updateExpense(editingId, form);
        toast.success("Expense updated");
      } else {
        await expenseService.createExpense(form);
        toast.success("Expense added");
      }
      setModalOpen(false);
      fetchExpenses();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to save expense");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this expense?")) return;
    try {
      await expenseService.deleteExpense(id);
      toast.success("Expense deleted");
      fetchExpenses();
    } catch (err) {
      toast.error("Failed to delete expense");
    }
  };

  const total = expenses.reduce((sum, e) => sum + e.amount, 0);

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Expenses</h1>
          <p className="mt-1 text-sm text-slate-400">Total: <span className="text-slate-200 font-medium">${total.toFixed(2)}</span></p>
        </div>
        <button onClick={openAddModal} className="btn-primary">
          <Plus size={16} /> Add Expense
        </button>
      </div>

      {loading ? (
        <Loader />
      ) : expenses.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No expenses recorded yet.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-slate-400">
                <th className="px-5 py-3 font-medium">Title</th>
                <th className="px-5 py-3 font-medium">Category</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Date</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {expenses.map((exp) => (
                <tr key={exp._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 font-medium">{exp.title}</td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${categoryColor[exp.category] || categoryColor.General}`}>
                      {exp.category}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-slate-200">${exp.amount.toFixed(2)}</td>
                  <td className="px-5 py-3.5 text-slate-400">{new Date(exp.date).toLocaleDateString()}</td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEditModal(exp)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100">
                        <Pencil size={15} />
                      </button>
                      <button onClick={() => handleDelete(exp._id)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400">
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
          <div className="card w-full max-w-md p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">{editingId ? "Edit Expense" : "Add Expense"}</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="label">Title *</label>
                <input required className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Category</label>
                  <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                    <option value="General">General</option>
                    <option value="Rent">Rent</option>
                    <option value="Salaries">Salaries</option>
                    <option value="Marketing">Marketing</option>
                    <option value="Software">Software</option>
                    <option value="Travel">Travel</option>
                    <option value="Utilities">Utilities</option>
                  </select>
                </div>
                <div>
                  <label className="label">Amount ($) *</label>
                  <input type="number" min="0" required className="input-field" value={form.amount} onChange={(e) => setForm({ ...form, amount: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <label className="label">Date</label>
                <input type="date" className="input-field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="label">Notes</label>
                <textarea className="input-field" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>
              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Saving..." : editingId ? "Save Changes" : "Add Expense"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Expenses;
