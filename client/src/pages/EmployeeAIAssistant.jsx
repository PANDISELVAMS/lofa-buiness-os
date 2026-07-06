import { useState } from "react";
import { Sparkles, Clock, TrendingUp, Lightbulb, MessageCircle } from "lucide-react";
import toast from "react-hot-toast";
import * as portalService from "../services/employeePortalService";
import Loader from "../components/Loader";

const topics = [
  { value: "time-management", label: "Time Management", icon: Clock },
  { value: "skills", label: "Skills to Learn", icon: TrendingUp },
  { value: "work-ideas", label: "Unique Work Ideas", icon: Lightbulb },
  { value: "general", label: "Ask Anything", icon: MessageCircle },
];

const EmployeeAIAssistant = () => {
  const [topic, setTopic] = useState("time-management");
  const [question, setQuestion] = useState("");
  const [advice, setAdvice] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleAsk = async () => {
    setLoading(true);
    setAdvice(null);
    try {
      const res = await portalService.getMyWorkAdvice(topic, question);
      setAdvice(res.advice);
    } catch (err) {
      toast.error(err.response?.data?.message || "AI request failed. Ask your admin to check the Gemini API key.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div>
      <div className="mb-6 flex items-center gap-2">
        <Sparkles size={22} className="text-brand-purple" />
        <h1 className="text-2xl font-semibold tracking-tight">My AI Assistant</h1>
      </div>
      <p className="mb-6 text-sm text-slate-400">
        Get quick, personal advice on time management, skills to grow, or a work-related doubt.
      </p>

      <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {topics.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            onClick={() => setTopic(value)}
            className={`flex flex-col items-center gap-2 rounded-lg border p-4 text-center transition ${
              topic === value ? "border-brand-purple bg-brand-purple/10" : "border-white/10 hover:bg-white/5"
            }`}
          >
            <Icon size={20} className={topic === value ? "text-brand-purple" : "text-slate-400"} />
            <span className="text-xs font-medium text-slate-300">{label}</span>
          </button>
        ))}
      </div>

      <div className="card p-6">
        <label className="label">
          {topic === "general" ? "What's on your mind?" : "Add more context (optional)"}
        </label>
        <div className="flex gap-2">
          <input
            className="input-field"
            placeholder={
              topic === "time-management"
                ? "e.g. I keep missing deadlines on multi-step tasks"
                : topic === "skills"
                ? "e.g. I want to grow into a team lead role"
                : topic === "work-ideas"
                ? "e.g. Ideas for improving our team's reporting process"
                : "Ask anything work-related..."
            }
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
          />
          <button onClick={handleAsk} disabled={loading} className="btn-primary shrink-0">
            {loading ? "Thinking..." : "Ask"}
          </button>
        </div>

        {loading && <Loader />}

        {advice && (
          <div className="mt-6 border-t border-white/5 pt-6">
            <p className="text-sm text-slate-300">{advice.summary}</p>
            <ul className="mt-3 space-y-2">
              {advice.tips?.map((tip, i) => (
                <li key={i} className="flex gap-2 text-sm text-slate-300">
                  <span className="text-brand-purple">•</span> {tip}
                </li>
              ))}
            </ul>
            {advice.encouragement && (
              <p className="mt-4 rounded-lg bg-brand-purple/10 p-3 text-sm text-brand-purple">{advice.encouragement}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default EmployeeAIAssistant;
