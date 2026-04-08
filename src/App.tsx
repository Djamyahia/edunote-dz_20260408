import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { ParentProvider } from './contexts/ParentContext';
import { SchoolYearProvider } from './contexts/SchoolYearContext';
import { LanguageProvider } from './contexts/LanguageContext';
import './lib/i18n';
import SchoolYears from './pages/SchoolYears';



import Landing from './pages/Landing';
import LandingWrapper from './pages/LandingWrapper';
import LandingHome from './pages/landing/LandingHome';
import ForSchools from './pages/landing/ForSchools';
import ForTeachers from './pages/landing/ForTeachers';
import ForParents from './pages/landing/ForParents';
import ForStudents from './pages/landing/ForStudents';
import Tutorial from './pages/landing/Tutorial';
import Contact from './pages/landing/Contact';
import Pricing from './pages/landing/Pricing';
import Advantages from './pages/landing/Advantages';
import Demo from './pages/Demo';
import Register from './pages/Register';
import SchoolSelection from './pages/SchoolSelection';
import Login from './pages/Login';
import ActivateAccount from './pages/ActivateAccount';
import PasswordRecovery from './pages/PasswordRecovery';
import PasswordReset from './pages/PasswordReset';
import Dashboard from './pages/Dashboard';
import Layout from './components/Layout';
import Classes from './pages/Classes';
import Students from './pages/Students';
import Teachers from './pages/Teachers';
import Attendance from './pages/Attendance';
import Schedule from './pages/Schedule';
import Absences from './pages/Absences';
import Messages from './pages/Messages';
import Communications from './pages/Communications';
import Profile from './pages/Profile';
import GradeManagement from './pages/GradeManagement';
import ReportCards from './pages/ReportCards';
import AccountManagement from './pages/AccountManagement';
import Homework from './pages/Homework';
import BulletinSettings from './pages/BulletinSettings';
import SchoolSettings from './pages/SchoolSettings';
import DefaultSubjects from './pages/DefaultSubjects';
import LanguageTest from './pages/LanguageTest';
import StaffLogin from './pages/StaffLogin';
import SuperAdminDashboard from './pages/SuperAdminDashboard';
import SuperAdminSchools from './pages/SuperAdminSchools';
import SuperAdminUsers from './pages/SuperAdminUsers';
import SuperAdminPendingSchools from './pages/SuperAdminPendingSchools';
import SchoolRegistration from './pages/SchoolRegistration';

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { user, loading } = useAuth();
  const isImpersonating = localStorage.getItem('impersonation_mode') === 'true';

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-xl text-gray-600">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/" replace />;
  }

  // Don't redirect to activate-account if impersonating
  if (user.must_change_password && !isImpersonating) {
    return <Navigate to="/activate-account" replace />;
  }

  return (
    <SchoolYearProvider>
      <ParentProvider>
        <Layout>{children}</Layout>
      </ParentProvider>
    </SchoolYearProvider>
  );
}

function AppRoutes() {
  const { user } = useAuth();

  return (
    <Routes>
      <Route
  path="/"
  element={
    user
      ? <Navigate to="/dashboard" />
      : (
        <LandingWrapper>
          <LandingHome />
        </LandingWrapper>
      )
  }
/>

      <Route path="/home" element={<LandingWrapper><LandingHome /></LandingWrapper>} />
      <Route path="/advantages" element={<LandingWrapper><Advantages /></LandingWrapper>} />
      <Route path="/for-schools" element={<LandingWrapper><ForSchools /></LandingWrapper>} />
      <Route path="/for-teachers" element={<LandingWrapper><ForTeachers /></LandingWrapper>} />
      <Route path="/for-parents" element={<LandingWrapper><ForParents /></LandingWrapper>} />
      <Route path="/for-students" element={<LandingWrapper><ForStudents /></LandingWrapper>} />
      <Route path="/tutorial" element={<LandingWrapper><Tutorial /></LandingWrapper>} />
      <Route path="/contact" element={<LandingWrapper><Contact /></LandingWrapper>} />
      <Route path="/pricing" element={<LandingWrapper><Pricing /></LandingWrapper>} />
      <Route path="/demo" element={<Demo />} />
      <Route path="/language-test" element={<LanguageTest />} />
      <Route path="/register" element={user ? <Navigate to="/dashboard" /> : <Register />} />
      <Route path="/register-school" element={<SchoolRegistration />} />
      <Route path="/schools" element={user ? <Navigate to="/dashboard" /> : <SchoolSelection />} />
      <Route path="/login" element={user ? <Navigate to="/dashboard" /> : <Login />} />
      <Route path="/staff-login" element={user ? <Navigate to="/super-admin" /> : <StaffLogin />} />
      <Route path="/password-recovery" element={user ? <Navigate to="/dashboard" /> : <PasswordRecovery />} />
      <Route path="/reset-password" element={user ? <Navigate to="/dashboard" /> : <PasswordReset />} />
      <Route path="/activate-account" element={<ActivateAccount />} />

      <Route path="/super-admin" element={user?.role === 'super_admin' ? <SuperAdminDashboard /> : <Navigate to="/schools" />} />
      <Route path="/super-admin/schools" element={user?.role === 'super_admin' ? <SuperAdminSchools /> : <Navigate to="/schools" />} />
      <Route path="/super-admin/users" element={user?.role === 'super_admin' ? <SuperAdminUsers /> : <Navigate to="/schools" />} />
      <Route path="/super-admin/pending-schools" element={user?.role === 'super_admin' ? <SuperAdminPendingSchools /> : <Navigate to="/schools" />} />

      <Route
        path="/dashboard"
        element={
          <PrivateRoute>
            <Dashboard />
          </PrivateRoute>
        }
      />

      <Route
        path="/attendance"
        element={
          <PrivateRoute>
            <Attendance />
          </PrivateRoute>
        }
      />

      <Route
        path="/absences"
        element={
          <PrivateRoute>
            <Absences />
          </PrivateRoute>
        }
      />

      <Route
        path="/schedule"
        element={
          <PrivateRoute>
            <Schedule />
          </PrivateRoute>
        }
      />

      <Route
        path="/teachers"
        element={
          <PrivateRoute>
            <Teachers />
          </PrivateRoute>
        }
      />

      <Route
        path="/students"
        element={
          <PrivateRoute>
            <Students />
          </PrivateRoute>
        }
      />

      <Route
        path="/classes"
        element={
          <PrivateRoute>
            <Classes />
          </PrivateRoute>
        }
      />

      <Route
        path="/communications"
        element={
          <PrivateRoute>
            <Communications />
          </PrivateRoute>
        }
      />

      <Route
        path="/announcements"
        element={
          <PrivateRoute>
            <Communications />
          </PrivateRoute>
        }
      />

      <Route
        path="/profile"
        element={
          <PrivateRoute>
            <Profile />
          </PrivateRoute>
        }
      />

      <Route
        path="/grade-management"
        element={
          <PrivateRoute>
            <GradeManagement />
          </PrivateRoute>
        }
      />

      <Route
        path="/report-cards"
        element={
          <PrivateRoute>
            <ReportCards />
          </PrivateRoute>
        }
      />

      <Route
        path="/homework"
        element={
          <PrivateRoute>
            <Homework />
          </PrivateRoute>
        }
      />

      <Route
        path="/account-management"
        element={
          <PrivateRoute>
            <AccountManagement />
          </PrivateRoute>
        }
      />

      <Route 
        path="/school-years" 
        element={
          <PrivateRoute>
            <SchoolYears /> 
          </PrivateRoute>
        }
      />


      <Route
        path="/bulletin-settings"
        element={
          <PrivateRoute>
            <BulletinSettings />
          </PrivateRoute>
        }
      />

      <Route
        path="/messages"
        element={
          <PrivateRoute>
            <Messages />
          </PrivateRoute>
        }
      />

      <Route
        path="/school-settings"
        element={
          <PrivateRoute>
            <SchoolSettings />
          </PrivateRoute>
        }
      />

      <Route
        path="/default-subjects"
        element={
          <PrivateRoute>
            <DefaultSubjects />
          </PrivateRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
} 


import ScrollToTop from './components/ScrollToTop';

function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
      <LanguageProvider>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  );
}



export default App;
