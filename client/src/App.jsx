import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/layout/ProtectedRoute'
import AppShell from './layouts/AppShell'
import AuthLayout from './layouts/AuthLayout'
import LoginPage from './pages/auth/LoginPage'
import RegisterPage from './pages/auth/RegisterPage'
import PublicFeedbackPage from './pages/public/PublicFeedbackPage'
import DashboardPlaceholderPage from './pages/dashboard/DashboardPlaceholderPage'
import TargetsPage from './pages/dashboard/TargetsPage'
import TargetFormPage from './pages/dashboard/TargetFormPage'
import NotFoundPage from './pages/NotFoundPage'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route element={<AuthLayout />}>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
          </Route>

          <Route path="/feedback/:slug" element={<PublicFeedbackPage />} />

          <Route element={<ProtectedRoute />}>
            <Route element={<AppShell />}>
              <Route path="/dashboard" element={<DashboardPlaceholderPage />} />
              <Route path="/dashboard/targets" element={<TargetsPage />} />
              <Route path="/dashboard/targets/new" element={<TargetFormPage />} />
              <Route path="/dashboard/targets/:targetId/edit" element={<TargetFormPage />} />
              <Route path="/dashboard/feedback" element={<DashboardPlaceholderPage section="Feedback" />} />
              <Route path="/dashboard/feedback/:feedbackId" element={<DashboardPlaceholderPage section="Feedback details" />} />
            </Route>
          </Route>

          <Route path="/" element={<Navigate to="/dashboard" replace />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App
