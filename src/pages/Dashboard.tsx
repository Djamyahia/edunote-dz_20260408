import React from 'react';
import { useAuth } from '../contexts/AuthContext';
import { getEffectiveRole } from '../lib/impersonation';
import AdminDashboard from './dashboards/AdminDashboard';
import TeacherDashboard from './dashboards/TeacherDashboard';
import StudentDashboard from './dashboards/StudentDashboard';
import ParentDashboard from './dashboards/ParentDashboard';

export default function Dashboard() {
  const { user } = useAuth();

  if (!user) return null;

  // Get the effective role (considers impersonation)
  const effectiveRole = getEffectiveRole(user);

  switch (effectiveRole) {
    case 'admin':
      return <AdminDashboard />;
    case 'teacher':
      return <TeacherDashboard />;
    case 'student':
      return <StudentDashboard />;
    case 'parent':
      return <ParentDashboard />;
    default:
      return <div>Unknown role</div>;
  }
}
