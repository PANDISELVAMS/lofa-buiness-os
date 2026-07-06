import { Routes, Route, Navigate } from "react-router-dom";
import AuthLayout from "./layouts/AuthLayout";
import DashboardLayout from "./layouts/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import StaffOnlyRoute from "./components/StaffOnlyRoute";

import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import ResetPassword from "./pages/ResetPassword";
import JoinTeam from "./pages/JoinTeam";
import Dashboard from "./pages/Dashboard";
import Clients from "./pages/Clients";
import ClientProfile from "./pages/ClientProfile";
import Projects from "./pages/Projects";
import ProjectDetail from "./pages/ProjectDetail";
import Tasks from "./pages/Tasks";
import Employees from "./pages/Employees";
import EmployeeProfile from "./pages/EmployeeProfile";
import Attendance from "./pages/Attendance";
import Invoices from "./pages/Invoices";
import Expenses from "./pages/Expenses";
import AIAssistant from "./pages/AIAssistant";
import Calendar from "./pages/Calendar";
import Analytics from "./pages/Analytics";
import Reports from "./pages/Reports";
import Settings from "./pages/Settings";
import EmployeePortal from "./pages/EmployeePortal";
import EmployeeAIAssistant from "./pages/EmployeeAIAssistant";
import NotFound from "./pages/NotFound";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      {/* Note: an "employee" role hitting /dashboard is redirected to /portal
          by StaffOnlyRoute below, so root "/" naturally lands them in the right place. */}

      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password/:token" element={<ResetPassword />} />
        <Route path="/join/:token" element={<JoinTeam />} />
      </Route>

      <Route
        element={
          <ProtectedRoute>
            <DashboardLayout />
          </ProtectedRoute>
        }
      >
        {/* Employee self-service portal - available to everyone, but it's the
            ONLY landing page for the "employee" role (see StaffOnlyRoute below) */}
        <Route path="/portal" element={<EmployeePortal />} />
        <Route path="/my-ai-assistant" element={<EmployeeAIAssistant />} />

        {/* Admin/manager company-wide pages - employees get redirected to /portal */}
        <Route path="/dashboard" element={<StaffOnlyRoute><Dashboard /></StaffOnlyRoute>} />
        <Route path="/clients" element={<StaffOnlyRoute><Clients /></StaffOnlyRoute>} />
        <Route path="/clients/:id" element={<StaffOnlyRoute><ClientProfile /></StaffOnlyRoute>} />
        <Route path="/projects" element={<StaffOnlyRoute><Projects /></StaffOnlyRoute>} />
        <Route path="/projects/:id" element={<StaffOnlyRoute><ProjectDetail /></StaffOnlyRoute>} />
        <Route path="/tasks" element={<StaffOnlyRoute><Tasks /></StaffOnlyRoute>} />
        <Route path="/employees" element={<StaffOnlyRoute><Employees /></StaffOnlyRoute>} />
        <Route path="/employees/:id" element={<StaffOnlyRoute><EmployeeProfile /></StaffOnlyRoute>} />
        <Route path="/attendance" element={<StaffOnlyRoute><Attendance /></StaffOnlyRoute>} />
        <Route path="/invoices" element={<StaffOnlyRoute><Invoices /></StaffOnlyRoute>} />
        <Route path="/expenses" element={<StaffOnlyRoute><Expenses /></StaffOnlyRoute>} />
        <Route path="/analytics" element={<StaffOnlyRoute><Analytics /></StaffOnlyRoute>} />
        <Route path="/ai-assistant" element={<StaffOnlyRoute><AIAssistant /></StaffOnlyRoute>} />
        <Route path="/calendar" element={<StaffOnlyRoute><Calendar /></StaffOnlyRoute>} />
        <Route path="/reports" element={<StaffOnlyRoute><Reports /></StaffOnlyRoute>} />

        {/* Settings is shared - profile/password apply to everyone; the page itself
            hides business/team sections from non-admin/manager roles */}
        <Route path="/settings" element={<Settings />} />
      </Route>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}

export default App;