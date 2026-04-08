import type { User } from '../types';

export function isImpersonating(): boolean {
  return localStorage.getItem('impersonation_mode') === 'true';
}

export function getImpersonationSchool() {
  const schoolData = localStorage.getItem('impersonation_school');
  return schoolData ? JSON.parse(schoolData) : null;
}

export function exitImpersonation(): void {
  localStorage.removeItem('impersonation_mode');
  localStorage.removeItem('impersonation_school');
  localStorage.removeItem('edunote_selected_school');
}

export function getEffectiveRole(user: User | null): string | null {
  if (!user) return null;

  // If super_admin is in impersonation mode, treat them as admin
  if (user.role === 'super_admin' && isImpersonating()) {
    return 'admin';
  }

  return user.role;
}

export function hasAdminAccess(user: User | null): boolean {
  if (!user) return false;

  // Super admin always has admin access
  if (user.role === 'super_admin') return true;

  // Regular admin has access
  if (user.role === 'admin') return true;

  return false;
}

export function canManageUsers(user: User | null): boolean {
  return hasAdminAccess(user);
}

export function canManageSchool(user: User | null): boolean {
  return user?.role === 'super_admin';
}
