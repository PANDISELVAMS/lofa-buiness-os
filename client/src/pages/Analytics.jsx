import { useEffect, useState } from "react";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from "chart.js";
import * as analyticsService from "../services/analyticsService";
import Loader from "../components/Loader";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, BarElement, ArcElement, Tooltip, Legend);

const chartOptions = {
  plugins: { legend: { labels: { color: "#cbd5e1" } } },
  scales: {
    x: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.05)" } },
    y: { ticks: { color: "#94a3b8" }, grid: { color: "rgba(255,255,255,0.05)" } },
  },
};

const Analytics = () => {
  const [revExp, setRevExp] = useState(null);
  const [growth, setGrowth] = useState(null);
  const [projectStats, setProjectStats] = useState(null);
  const [clientStats, setClientStats] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      analyticsService.getRevenueExpenseTrend(),
      analyticsService.getClientGrowth(),
      analyticsService.getProjectAnalytics(),
      analyticsService.getClientAnalytics(),
    ])
      .then(([re, g, p, c]) => {
        setRevExp(re);
        setGrowth(g);
        setProjectStats(p);
        setClientStats(c);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;

  const revExpData = {
    labels: revExp?.labels || [],
    datasets: [
      { label: "Revenue", data: revExp?.revenue || [], borderColor: "#22c55e", backgroundColor: "#22c55e33", tension: 0.3 },
      { label: "Expenses", data: revExp?.expenses || [], borderColor: "#ef4444", backgroundColor: "#ef444433", tension: 0.3 },
    ],
  };

  const growthData = {
    labels: growth?.labels || [],
    datasets: [{ label: "New Clients", data: growth?.data || [], backgroundColor: "#7c5cff" }],
  };

  const projectStatusData = {
    labels: projectStats?.byStatus?.map((s) => s._id) || [],
    datasets: [
      {
        data: projectStats?.byStatus?.map((s) => s.count) || [],
        backgroundColor: ["#f59e0b", "#3b82f6", "#22c55e"],
      },
    ],
  };

  const clientStatusData = {
    labels: clientStats?.byStatus?.map((s) => s._id) || [],
    datasets: [
      {
        data: clientStats?.byStatus?.map((s) => s.count) || [],
        backgroundColor: ["#22c55e", "#64748b", "#f59e0b"],
      },
    ],
  };

  return (
    <div>
      <h1 className="mb-6 text-2xl font-semibold tracking-tight">Analytics</h1>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Revenue vs Expenses (last 6 months)</h2>
          <div className="h-72">
            <Line data={revExpData} options={chartOptions} />
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Client Growth</h2>
          <div className="h-64">
            <Bar data={growthData} options={chartOptions} />
          </div>
        </div>

        <div className="card p-5">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Project Status Breakdown</h2>
          <div className="mx-auto h-64 w-64">
            <Doughnut data={projectStatusData} options={{ plugins: { legend: { position: "bottom", labels: { color: "#cbd5e1" } } } }} />
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h2 className="mb-4 text-sm font-medium text-slate-300">Client Status Breakdown</h2>
          <div className="mx-auto h-64 w-64">
            <Doughnut data={clientStatusData} options={{ plugins: { legend: { position: "bottom", labels: { color: "#cbd5e1" } } } }} />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Analytics;
