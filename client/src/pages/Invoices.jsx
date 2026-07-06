import { useEffect, useState } from "react";
import { Plus, Trash2, Download, X, DollarSign } from "lucide-react";
import toast from "react-hot-toast";
import * as invoiceService from "../services/invoiceService";
import * as clientService from "../services/clientService";
import Loader from "../components/Loader";

const emptyItem = { description: "", quantity: 1, rate: 0 };
const emptyForm = { client: "", dueDate: "", gstPercent: 0, notes: "", items: [{ ...emptyItem }] };

const statusColor = {
  Paid: "bg-green-500/15 text-green-400",
  Partial: "bg-blue-500/15 text-blue-400",
  Pending: "bg-amber-500/15 text-amber-400",
  Overdue: "bg-red-500/15 text-red-400",
};

const Invoices = () => {
  const [invoices, setInvoices] = useState([]);
  const [clients, setClients] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [payModal, setPayModal] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);

  const fetchInvoices = async (status = "") => {
    setLoading(true);
    try {
      const res = await invoiceService.getInvoices(status ? { status } : {});
      setInvoices(res.invoices);
    } catch (err) {
      toast.error("Failed to load invoices");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInvoices();
    clientService.getClients().then((res) => setClients(res.clients));
  }, []);

  useEffect(() => {
    fetchInvoices(statusFilter);
  }, [statusFilter]);

  const openAddModal = () => {
    if (clients.length === 0) {
      toast.error("Add a client first before creating an invoice");
      return;
    }
    setForm({ ...emptyForm, client: clients[0]._id });
    setModalOpen(true);
  };

  const updateItem = (idx, field, value) => {
    const items = [...form.items];
    items[idx] = { ...items[idx], [field]: value };
    setForm({ ...form, items });
  };

  const addItem = () => setForm({ ...form, items: [...form.items, { ...emptyItem }] });
  const removeItem = (idx) => setForm({ ...form, items: form.items.filter((_, i) => i !== idx) });

  const subtotal = form.items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.rate) || 0), 0);
  const total = subtotal + (subtotal * (Number(form.gstPercent) || 0)) / 100;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await invoiceService.createInvoice(form);
      toast.success("Invoice created");
      setModalOpen(false);
      fetchInvoices(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create invoice");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Delete this invoice?")) return;
    try {
      await invoiceService.deleteInvoice(id);
      toast.success("Invoice deleted");
      fetchInvoices(statusFilter);
    } catch (err) {
      toast.error("Failed to delete invoice");
    }
  };

  const handleDownload = (inv) => {
    invoiceService.downloadInvoicePDF(inv._id, inv.invoiceNumber);
  };

  const handleRecordPayment = async (e) => {
    e.preventDefault();
    try {
      await invoiceService.recordPayment(payModal._id, { amount: Number(payAmount) });
      toast.success("Payment recorded");
      setPayModal(null);
      setPayAmount("");
      fetchInvoices(statusFilter);
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to record payment");
    }
  };

  return (
    <div>
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">Invoices</h1>
        <div className="flex flex-col gap-3 sm:flex-row">
          <select className="input-field sm:w-48" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="Paid">Paid</option>
            <option value="Partial">Partial</option>
            <option value="Pending">Pending</option>
            <option value="Overdue">Overdue</option>
          </select>
          <button onClick={openAddModal} className="btn-primary">
            <Plus size={16} /> Create Invoice
          </button>
        </div>
      </div>

      {loading ? (
        <Loader />
      ) : invoices.length === 0 ? (
        <div className="card p-10 text-center text-slate-400">No invoices yet.</div>
      ) : (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[700px] text-left text-sm">
            <thead>
              <tr className="border-b border-white/5 text-slate-400">
                <th className="px-5 py-3 font-medium">Invoice #</th>
                <th className="px-5 py-3 font-medium">Client</th>
                <th className="px-5 py-3 font-medium">Amount</th>
                <th className="px-5 py-3 font-medium">Due Date</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {invoices.map((inv) => (
                <tr key={inv._id} className="border-b border-white/5 last:border-0 hover:bg-white/[0.02]">
                  <td className="px-5 py-3.5 font-medium">{inv.invoiceNumber}</td>
                  <td className="px-5 py-3.5 text-slate-400">{inv.client?.name || "—"}</td>
                  <td className="px-5 py-3.5 text-slate-200">
                    ${inv.amount.toFixed(2)}
                    {inv.status === "Partial" && (
                      <span className="ml-1 text-xs text-slate-500">(${inv.amountPaid?.toFixed(2)} paid)</span>
                    )}
                  </td>
                  <td className="px-5 py-3.5 text-slate-400">{new Date(inv.dueDate).toLocaleDateString()}</td>
                  <td className="px-5 py-3.5">
                    <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${statusColor[inv.status]}`}>{inv.status}</span>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex justify-end gap-2">
                      {inv.status !== "Paid" && (
                        <button onClick={() => setPayModal(inv)} className="rounded-md p-1.5 text-slate-400 hover:bg-green-500/10 hover:text-green-400" title="Record payment">
                          <DollarSign size={15} />
                        </button>
                      )}
                      <button onClick={() => handleDownload(inv)} className="rounded-md p-1.5 text-slate-400 hover:bg-white/10 hover:text-slate-100" title="Download PDF">
                        <Download size={15} />
                      </button>
                      <button onClick={() => handleDelete(inv._id)} className="rounded-md p-1.5 text-slate-400 hover:bg-red-500/10 hover:text-red-400">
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
          <div className="card w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Create Invoice</h2>
              <button onClick={() => setModalOpen(false)} className="text-slate-400 hover:text-slate-100">
                <X size={20} />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">Client *</label>
                  <select required className="input-field" value={form.client} onChange={(e) => setForm({ ...form, client: e.target.value })}>
                    {clients.map((c) => (
                      <option key={c._id} value={c._id}>{c.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Due Date *</label>
                  <input type="date" required className="input-field" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
                </div>
              </div>

              <div>
                <label className="label">Line Items</label>
                <div className="space-y-2">
                  {form.items.map((item, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        className="input-field flex-1"
                        placeholder="Description"
                        value={item.description}
                        onChange={(e) => updateItem(idx, "description", e.target.value)}
                        required
                      />
                      <input
                        type="number"
                        min="1"
                        className="input-field w-20"
                        placeholder="Qty"
                        value={item.quantity}
                        onChange={(e) => updateItem(idx, "quantity", Number(e.target.value))}
                      />
                      <input
                        type="number"
                        min="0"
                        className="input-field w-28"
                        placeholder="Rate"
                        value={item.rate}
                        onChange={(e) => updateItem(idx, "rate", Number(e.target.value))}
                      />
                      {form.items.length > 1 && (
                        <button type="button" onClick={() => removeItem(idx)} className="text-slate-400 hover:text-red-400">
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <button type="button" onClick={addItem} className="mt-2 text-xs text-brand-purple hover:underline">
                  + Add line item
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">GST (%)</label>
                  <input type="number" min="0" className="input-field" value={form.gstPercent} onChange={(e) => setForm({ ...form, gstPercent: Number(e.target.value) })} />
                </div>
                <div className="flex flex-col justify-end text-right">
                  <p className="text-xs text-slate-500">Subtotal: ${subtotal.toFixed(2)}</p>
                  <p className="text-sm font-semibold text-slate-100">Total: ${total.toFixed(2)}</p>
                </div>
              </div>

              <div>
                <label className="label">Notes</label>
                <textarea className="input-field" rows={2} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} />
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
                <button type="submit" disabled={saving} className="btn-primary">
                  {saving ? "Creating..." : "Create Invoice"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {payModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="card w-full max-w-sm p-6">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-semibold">Record Payment</h2>
              <button onClick={() => setPayModal(null)} className="text-slate-400 hover:text-slate-100">
                <X size={20} />
              </button>
            </div>
            <p className="mb-3 text-sm text-slate-400">
              Invoice {payModal.invoiceNumber} — Remaining ${(payModal.amount - (payModal.amountPaid || 0)).toFixed(2)} of ${payModal.amount.toFixed(2)}
            </p>
            <form onSubmit={handleRecordPayment} className="space-y-4">
              <div>
                <label className="label">Amount Received ($)</label>
                <input type="number" min="0" required className="input-field" value={payAmount} onChange={(e) => setPayAmount(e.target.value)} />
              </div>
              <div className="flex justify-end gap-3">
                <button type="button" onClick={() => setPayModal(null)} className="btn-secondary">Cancel</button>
                <button type="submit" className="btn-primary">Record</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Invoices;
