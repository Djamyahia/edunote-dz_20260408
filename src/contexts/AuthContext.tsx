import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import type { User, School } from '../types';
 
interface AuthContextType {
  user: User | null;
  school: School | null;
  loading: boolean;
  login: (username: string, password: string, schoolId: string) => Promise<{ success: boolean; mustChangePassword?: boolean; error?: string }>;
  logout: () => Promise<void>;
  activateAccount: (newPassword: string, email?: string, phone?: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  setSchool: (school: School | null) => void;
  setUser: (user: User | null) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [school, setSchool] = useState<School | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
  const savedUser = localStorage.getItem('edunote_user');
  const savedSchool = localStorage.getItem('edunote_school');
  const impersonationSchool = localStorage.getItem('impersonation_school');
  const isImpersonating = localStorage.getItem('impersonation_mode') === 'true';

  if (savedUser) {
    setUser(JSON.parse(savedUser));
  }

  // If impersonating, use impersonation school, otherwise use saved school
  if (isImpersonating && impersonationSchool) {
    setSchool(JSON.parse(impersonationSchool));
  } else if (savedSchool) {
    setSchool(JSON.parse(savedSchool));
  }

  setLoading(false);
}, []);


  const login = async (username: string, password: string, schoolId: string) => {
    try {
      // Use the login_user RPC function to bypass RLS policies
      const { data: userData, error: loginError } = await supabase.rpc('login_user', {
        p_username: username,
        p_password: password,
        p_school_id: schoolId,
      });

      if (loginError || !userData) {
        console.error('Login error:', loginError);
        return { success: false, error: 'Invalid credentials' };
      }

      // Get school data
      const { data: schoolData } = await supabase
        .from('schools')
        .select('*')
        .eq('id', schoolId)
        .single();

      const user = userData as User;

      // Try to sign in with Supabase Auth if user has auth account
      try {
        const authEmail = user.auth_email;
        const { error: authSignInError } = await supabase.auth.signInWithPassword({
          email: authEmail,
          password: password,
        });
        if (authSignInError) {
          console.warn('Auth sign in failed:', authSignInError.message);
        } else {
          console.log('Auth sign in successful for:', authEmail);
        }
      } catch (authError) {
        console.warn('Auth sign in exception:', authError);
      }


      setUser(user);
      setSchool(schoolData);
      localStorage.setItem('edunote_user', JSON.stringify(user));
      localStorage.setItem('edunote_school', JSON.stringify(schoolData));

      return {
        success: true,
        mustChangePassword: user.must_change_password,
      };
    } catch (error) {
      console.error('Login error:', error);
      return { success: false, error: 'Login failed' };
    }
  };

  const logout = async () => {
  await supabase.auth.signOut();

  setUser(null);
  setSchool(null);

  localStorage.removeItem('edunote_user');
  localStorage.removeItem('edunote_school');
  localStorage.removeItem('edunote_selected_school');
};
 

  const activateAccount = async (newPassword: string, email?: string, phone?: string) => {
    if (!user) return;

    const { data, error } = await supabase.rpc('change_user_password', {
      p_user_id: user.id,
      p_new_password: newPassword
    });

    if (error) throw error;

    const updates: any = {};
    if (email) updates.email = email;
    if (phone) updates.phone = phone;

    if (Object.keys(updates).length > 0) {
      const { data: updatedUser, error: updateError } = await supabase
        .from('users')
        .update(updates)
        .eq('id', user.id)
        .select()
        .single();

      if (updateError) throw updateError;

      setUser(updatedUser);
      localStorage.setItem('edunote_user', JSON.stringify(updatedUser));
    } else {
      setUser(data);
      localStorage.setItem('edunote_user', JSON.stringify(data));
    }
  };

  const refreshUser = async () => {
    if (!user) return;

    try {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', user.id)
        .single();

      if (error) throw error;

      setUser(data);
      localStorage.setItem('edunote_user', JSON.stringify(data));
    } catch (error) {
      console.error('Error refreshing user:', error);
    }
  };

  return (
    <AuthContext.Provider value={{ user, school, loading, login, logout, activateAccount, refreshUser, setSchool, setUser }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
