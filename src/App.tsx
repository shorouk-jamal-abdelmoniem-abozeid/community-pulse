import { BrowserRouter, Route, Routes } from 'react-router-dom';
import AdminRoute from './components/auth/AdminRoute';
import ProtectedRoute from './components/auth/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import PublicLayout from './layouts/PublicLayout';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminLayout from './pages/admin/AdminLayout';
import AdminNeedDetailsPage from './pages/admin/AdminNeedDetailsPage';
import AdminMessagesPage from './pages/admin/AdminMessagesPage';
import AdminNeedsPage from './pages/admin/AdminNeedsPage';
import AboutPage from './pages/public/AboutPage';
import ComingSoonPage from './pages/public/ComingSoonPage';
import ContactPage from './pages/public/ContactPage';
import HomePage from './pages/public/HomePage';
import LoginPage from './pages/public/LoginPage';
import NeedDetailsPage from './pages/public/NeedDetailsPage';
import NeedsPage from './pages/public/NeedsPage';
import NotFoundPage from './pages/public/NotFoundPage';
import RegisterPage from './pages/public/RegisterPage';
import ProfilePage from './pages/user/ProfilePage';
import EditNeedPage from './pages/user/EditNeedPage';
import SubmitNeedPage from './pages/user/SubmitNeedPage';
import InitiativeDetailsPage from './pages/public/InitiativeDetailsPage';
import InitiativesPage from './pages/public/InitiativesPage';
import ReportsPage from './pages/public/ReportsPage';
import SurveyDetailsPage from './pages/public/SurveyDetailsPage';
import SurveysPage from './pages/public/SurveysPage';
import NotificationsPage from './pages/user/NotificationsPage';
import DashboardPage from './pages/user/DashboardPage';
import { plannedRoutes } from './utils/navigation';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route element={<PublicLayout />}>
            <Route index element={<HomePage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/needs" element={<NeedsPage />} />
            <Route path="/needs/:id" element={<NeedDetailsPage />} />
            <Route path="/about" element={<AboutPage />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="/reports" element={<ReportsPage />} />
            <Route path="/surveys" element={<SurveysPage />} />
            <Route path="/surveys/:id" element={<SurveyDetailsPage />} />
            <Route path="/initiatives" element={<InitiativesPage />} />
            <Route path="/initiatives/:id" element={<InitiativeDetailsPage />} />
            {plannedRoutes.map((path) => (
              <Route key={path} path={path} element={<ComingSoonPage />} />
            ))}
            <Route element={<ProtectedRoute />}>
              <Route path="/dashboard" element={<DashboardPage />} />
              <Route path="/notifications" element={<NotificationsPage />} />
              <Route path="/profile" element={<ProfilePage />} />
              <Route path="/submit" element={<SubmitNeedPage />} />
              <Route path="/needs/:id/edit" element={<EditNeedPage />} />
            </Route>
            {/* Admin only (role = 'admin'); the database enforces the same rule with RLS */}
            <Route element={<AdminRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<AdminDashboardPage />} />
                <Route path="needs" element={<AdminNeedsPage />} />
                <Route path="needs/:id" element={<AdminNeedDetailsPage />} />
                <Route path="messages" element={<AdminMessagesPage />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  );
}
