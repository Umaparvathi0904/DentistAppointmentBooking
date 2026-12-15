import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { RoleProtectedRoute } from './components/auth/RoleProtectedRoute';
import { Header } from './components/common/Header';
import { Footer } from './components/common/Footer';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { SignupPage } from './pages/SignupPage';
import { PatientDashboardPage } from './pages/PatientDashboardPage';
import { BookingPage } from './pages/BookingPage';
import { MyAppointmentsPage } from './pages/MyAppointmentsPage';
import { ProfilePage } from './pages/ProfilePage';
import { ReceptionPage } from './pages/ReceptionPage';

export function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Header />
        <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignupPage />} />

          {/* Authenticated patient routes */}
          <Route
            path="/dashboard"
            element={
              <RoleProtectedRoute allowedRoles={['PATIENT']}>
                <PatientDashboardPage />
              </RoleProtectedRoute>
            }
          />
          <Route
            path="/book-appointment"
            element={
              <RoleProtectedRoute allowedRoles={['PATIENT']}>
                <BookingPage />
              </RoleProtectedRoute>
            }
          />
          <Route
            path="/my-appointments"
            element={
              <RoleProtectedRoute allowedRoles={['PATIENT']}>
                <MyAppointmentsPage />
              </RoleProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <RoleProtectedRoute allowedRoles={['PATIENT']}>
                <ProfilePage />
              </RoleProtectedRoute>
            }
          />

          {/* Receptionist route (isolated staff access) */}
          <Route path="/reception" element={<ReceptionPage />} />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Footer />
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
