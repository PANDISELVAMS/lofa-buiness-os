import { useState, useEffect } from "react";
import { Sparkles, TrendingUp, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import * as aiService from "../services/aiService";
import * as clientService from "../services/clientService";
import Loader from "../components/Loader";

const topics = [
  { value: "general", label: "General Advice" },
  { value: "marketing", label: "Marketing" },
  { value: "revenue", label: "Revenue" },
  { value: "growth", label: "Growth Strategy" },
  { value: "retention", label: "Customer Retention" },
];

const AIAssistant = () => {
  const [tab, setTab] = useState("advice");
  const [topic, setTopic] = useState("general");
  const [question, setQuestion] = useState("");
  const [advice, setAdvice] = useState(null);
  const [healthScore, setHealthScore] = useState(null);
  const [clients, setClients] = useState([]);
  const [selectedClient, setSelectedClient] = useState("");
  const [risk, setRisk] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    clientService.getClients().then((res) => {
      setClients(res.clients);
      if (res.clients.length) setSelectedClient(res.clients[0]._id);
    });
  }, []);

  const handleGetAdvice = async () => {
    setLoading(true);
    try {
      const res = await aiService.getBusinessAdvice(topic, question);
      setAdvice(res.advice);
    } catch (err) {
      toast.error(err.response?.data?.message || "AI request failed. Check your Gemini API key.");
    } finally {
      setLoading(false);
    }
  };

  const handleHealthScore = async () => {
    setLoading(true);
    try {
      const res = await aiService.getBusinessHealthScore();
      setHealthScore(res.healthScore);
    } catch (err) {
      toast.error(err.response?.data?.message || "AI request failed. Check your Gemini API key.");
    } finally {
      setLoading(false);
    }
  };

  const handleClientRisk = async () => {
    if (!selectedClient) return;
    setLoading(true);
    try {
      const res = await aiService.getClientRiskAnalysis(selectedClient);
      setRisk(res.riskAnalysis);
    } catch (err) {
      toast.error(err.response?.data?.message || "AI request failed. Check your Gemini API key.");
    } finally {
      setLoading(false);
    }
  };

  const tabs = [
    { id: "advice", label: "Business Advice", icon: Sparkles },
    { id: "health", label: "Health Score", icon: TrendingUp },
    { id: "risk", label: "Client Risk", icon: ShieldAlert },
  ];

  return (
    <div>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">AI Business Assistant</h1>
      <p className="mb-6 text-sm text-slate-400">Powered by Google Gemini. Requires GEMINI_API_KEY in your server .env.</p>

      <div className="mb-6 flex gap-2">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${
              tab === id ? "bg-brand-purple text-white" : "bg-white/5 text-slate-400 hover:bg-white/10"
            }`}
          >
            <Icon size={15} /> {label}
          </button>
        ))}
      </div>

      {tab === "advice" && (
        <div className="card p-6">
          <div className="mb-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Topic</label>
              <select className="input-field" value={topic} onChange={(e) => setTopic(e.target.value)}>
                {topics.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="label">Specific question (optional)</label>
              <input className="input-field" value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="e.g. How do I reduce late payments?" />
            </div>
          </div>
          <button onClick={handleGetAdvice} disabled={loading} className="btn-primary">
            {loading ? "Thinking..." : "Get Advice"}
          </button>

          {advice && (
            <div className="mt-6 border-t border-white/5 pt-6">
              <p className="text-sm text-slate-300">{advice.summary}</p>
              <ul className="mt-3 space-y-2">
                {advice.recommendations?.map((r, i) => (
                  <li key={i} className="flex gap-2 text-sm text-slate-300">
                    <span className="text-brand-purple">•</span> {r}
                  </li>
                ))}
              </ul>
              <span className="mt-3 inline-block rounded-full bg-brand-purple/15 px-3 py-1 text-xs font-medium text-brand-purple">
                Priority: {advice.priority}
              </span>
            </div>
          )}
        </div>
      )}

      {tab === "health" && (
        <div className="card p-6">
          <button onClick={handleHealthScore} disabled={loading} className="btn-primary">
            {loading ? "Analyzing..." : "Generate Health Score"}
          </button>

          {healthScore && (
            <div className="mt-6 border-t border-white/5 pt-6">
              <div className="mb-4 flex items-center gap-4">
                <div className="text-4xl font-bold text-brand-purple">{healthScore.score}</div>
                <div className="text-sm text-slate-400">out of 100</div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <h3 className="mb-2 text-sm font-medium text-green-400">Strengths</h3>
                  <ul className="space-y-1 text-sm text-slate-300">
                    {healthScore.strengths?.map((s, i) => <li key={i}>• {s}</li>)}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-2 text-sm font-medium text-amber-400">Weaknesses</h3>
                  <ul className="space-y-1 text-sm text-slate-300">
                    {healthScore.weaknesses?.map((w, i) => <li key={i}>• {w}</li>)}
                  </ul>
                </div>
              </div>
              <h3 className="mb-2 mt-4 text-sm font-medium text-brand-purple">Growth Suggestions</h3>
              <ul className="space-y-1 text-sm text-slate-300">
                {healthScore.growthSuggestions?.map((g, i) => <li key={i}>• {g}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {tab === "risk" && (
        <div className="card p-6">
          <div className="mb-4">
            <label className="label">Select Client</label>
            <select className="input-field" value={selectedClient} onChange={(e) => setSelectedClient(e.target.value)}>
              {clients.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
          </div>
          <button onClick={handleClientRisk} disabled={loading || !selectedClient} className="btn-primary">
            {loading ? "Analyzing..." : "Analyze Risk"}
          </button>

          {risk && (
            <div className="mt-6 border-t border-white/5 pt-6">
              <div className="mb-4 grid grid-cols-3 gap-4 text-center">
                <div className="card p-3">
                  <p className="text-xs text-slate-500">Trust Score</p>
                  <p className="text-xl font-semibold text-brand-purple">{risk.trustScore}</p>
                </div>
                <div className="card p-3">
                  <p className="text-xs text-slate-500">Late Payment Risk</p>
                  <p className="text-sm font-semibold">{risk.latePaymentRisk}</p>
                </div>
                <div className="card p-3">
                  <p className="text-xs text-slate-500">Delay Risk</p>
                  <p className="text-sm font-semibold">{risk.projectDelayRisk}</p>
                </div>
              </div>
              <h3 className="mb-2 text-sm font-medium text-slate-300">Recommendations</h3>
              <ul className="space-y-1 text-sm text-slate-300">
                {risk.recommendations?.map((r, i) => <li key={i}>• {r}</li>)}
              </ul>
            </div>
          )}
        </div>
      )}

      {loading && <Loader />}
    </div>
  );
};

export default AIAssistant;
