import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

// Wraps admin/manager-only pages (Clients, Projects, Employees, Invoices,
// Analytics, Reports, AI Assistant, company-wide Tasks/Dashboard). Employees
// get redirected to their own portal instead of seeing company-wide data.
const StaffOnlyRoute = ({ children }) => {
  const { user } = useAuth();
  if (user?.role === "employee") return <Navigate to="/portal" replace />;
  return children;
};

export default StaffOnlyRoute;
