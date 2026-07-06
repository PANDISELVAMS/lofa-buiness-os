import { useEffect, useState } from "react";
import { Users, FolderKanban, DollarSign, TrendingDown, Wallet, Clock } from "lucide-react";
import { Doughnut } from "react-chartjs-2";
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import * as dashboardService from "../services/dashboardService";
import StatCard from "../components/StatCard";
import Loader from "../components/Loader";
import { useAuth } from "../context/AuthContext";

ChartJS.register(ArcElement, Tooltip, Legend);

const Dashboard = () => {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardService
      .getDashboardStats()
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <Loader />;

  const stats = data?.stats || {};
  const activities = data?.recentActivities || [];

  const chartData = {
    labels: ["Pending", "In Progress", "Completed"],
    datasets: [
      {
        data: [
          stats.projectsByStatus?.Pending || 0,
          stats.projectsByStatus?.["In Progress"] || 0,
          stats.projectsByStatus?.Completed || 0,
        ],
        backgroundColor: ["#f59e0b", "#3b82f6", "#22c55e"],
        borderWidth: 0,
      },
    ],
  };

  return (
    <div>
      <div className="mb-6">
        <h1 className="text-2xl font-semibold tracking-tight">Welcome back, {user?.name?.split(" ")[0]} 👋</h1>
        <p className="mt-1 text-sm text-slate-400">Here's what's happening with your business today.</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Total Clients" value={stats.totalClients ?? 0} icon={Users} accent="purple" delay={0} />
        <StatCard label="Total Projects" value={stats.totalProjects ?? 0} icon={FolderKanban} accent="blue" delay={0.05} />
        <StatCard label="Revenue" value={`$${stats.revenue ?? 0}`} icon={DollarSign} accent="green" delay={0.1} />
        <StatCard label="Expenses" value={`$${stats.expenses ?? 0}`} icon={TrendingDown} accent="purple" delay={0.15} />
        <StatCard label="Profit" value={`$${stats.profit ?? 0}`} icon={Wallet} accent="green" delay={0.2} />
        <StatCard label="Pending Payments" value={`$${stats.pendingPayments ?? 0}`} icon={Clock} accent="blue" delay={0.25} />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="card p-5 lg:col-span-1">
          <h2 className="text-sm font-medium text-slate-300">Projects by Status</h2>
          <div className="mt-4 flex justify-center">
            <div className="h-56 w-56">
              <Doughnut
                data={chartData}
                options={{ plugins: { legend: { position: "bottom", labels: { color: "#cbd5e1" } } } }}
              />
            </div>
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h2 className="text-sm font-medium text-slate-300">Recent Activity</h2>
          <div className="mt-4 space-y-3">
            {activities.length === 0 && (
              <p className="text-sm text-slate-500">No activity yet. Add a client or project to get started.</p>
            )}
            {activities.map((a, i) => (
              <div key={i} className="flex items-center gap-3 border-b border-white/5 pb-3 last:border-0">
                <div className="h-2 w-2 shrink-0 rounded-full bg-brand-purple" />
                <p className="text-sm text-slate-300">{a.message}</p>
                <span className="ml-auto shrink-0 text-xs text-slate-500">
                  {new Date(a.date).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
