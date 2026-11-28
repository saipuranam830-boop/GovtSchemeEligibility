import { useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { useLanguage } from './context/LanguageContext';

// Common Components
import { AccessibilityBar } from './components/common/AccessibilityBar';
import { Navbar } from './components/common/Navbar';
import { Footer } from './components/common/Footer';
import { MobileBottomNav } from './components/common/MobileBottomNav';
import { LanguageModal } from './components/common/LanguageModal';

// Pages
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { ForgotPasswordPage } from './pages/ForgotPasswordPage';
import { DashboardPage } from './pages/DashboardPage';
import { ProfilePage } from './pages/ProfilePage';
import { AIChatPage } from './pages/AIChatPage';
import { SchemesPage } from './pages/SchemesPage';
import { SchemeDetailsPage } from './pages/SchemeDetailsPage';
import { DocumentUploadPage } from './pages/DocumentUploadPage';
import { SavedSchemesPage } from './pages/SavedSchemesPage';
import { ApplicationGuidancePage } from './pages/ApplicationGuidancePage';
import { DeadlineMonitoringPage } from './pages/DeadlineMonitoringPage';
import { HelpPage } from './pages/HelpPage';
import { AdminPage } from './pages/AdminPage';
import { DigiLockerCallbackPage } from './pages/DigiLockerCallbackPage';

// Protected Route Wrapper
const ProtectedRoute = ({ children, requiredRole }) => {
  const { isAuthenticated, user, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center text-slate-500 text-sm">
        Checking citizen authentication...
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requiredRole && user?.role !== requiredRole) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export function App() {
  const { hasChosenLanguage } = useLanguage();
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(!hasChosenLanguage);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 font-sans">
      {/* 1. Accessibility & High Contrast Toolbar */}
      <AccessibilityBar onOpenLanguageModal={() => setIsLanguageModalOpen(true)} />

      {/* 2. Main Navigation */}
      <Navbar onOpenLanguageModal={() => setIsLanguageModalOpen(true)} />

      {/* 3. Main Router View Area */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/schemes" element={<SchemesPage />} />
          <Route path="/schemes/:id" element={<SchemeDetailsPage />} />
          <Route path="/ai-assistant" element={<AIChatPage />} />
          <Route path="/guidance" element={<ApplicationGuidancePage />} />
          <Route path="/deadlines" element={<DeadlineMonitoringPage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/digilocker/callback" element={<DigiLockerCallbackPage />} />

          {/* Protected Citizen Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/documents"
            element={
              <ProtectedRoute>
                <DocumentUploadPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/saved"
            element={
              <ProtectedRoute>
                <SavedSchemesPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Admin Portal */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requiredRole="admin">
                <AdminPage />
              </ProtectedRoute>
            }
          />

          {/* Catch-all fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>

      {/* 4. Global Footer */}
      <Footer />

      {/* 5. Mobile Bottom Navigation */}
      <MobileBottomNav />

      {/* 6. Language Selection Modal */}
      <LanguageModal
        isOpen={isLanguageModalOpen}
        onClose={() => setIsLanguageModalOpen(false)}
      />
    </div>
  );
}

export default App;
