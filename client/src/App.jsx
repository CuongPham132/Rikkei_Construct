import { Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Layout from './components/Layout.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Dashboard from './pages/Dashboard.jsx';
import AccountsPage from './pages/system/AccountsPage.jsx';
import RolesPage from './pages/system/RolesPage.jsx';
import SystemLogsPage from './pages/system/SystemLogsPage.jsx';
import EmployeesPage from './pages/hr/EmployeesPage.jsx';
import ProposalsPage from './pages/projects/ProposalsPage.jsx';
import ProjectsPage from './pages/projects/ProjectsPage.jsx';
import ProgressPage from './pages/progress/ProgressPage.jsx';
import SitePage from './pages/site/SitePage.jsx';
import InventoryPage from './pages/inventory/InventoryPage.jsx';
import ContractsPage from './pages/contracts/ContractsPage.jsx';
import FinancePage from './pages/finance/FinancePage.jsx';
import AttendancePage from './pages/hr/AttendancePage.jsx';
import ReportsPage from './pages/reports/ReportsPage.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route element={<ProtectedRoute />}>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/system/accounts" element={<AccountsPage />} />
          <Route path="/system/roles" element={<RolesPage />} />
          <Route path="/system/logs" element={<SystemLogsPage />} />
          <Route path="/hr/employees" element={<EmployeesPage />} />
          <Route path="/proposals" element={<ProposalsPage />} />
          <Route path="/projects" element={<ProjectsPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/site" element={<SitePage />} />
          <Route path="/inventory" element={<InventoryPage />} />
          <Route path="/contracts" element={<ContractsPage />} />
          <Route path="/finance" element={<FinancePage />} />
          <Route path="/hr/attendance" element={<AttendancePage />} />
          <Route path="/reports" element={<ReportsPage />} />
        </Route>
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
