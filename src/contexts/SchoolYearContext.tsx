import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from './AuthContext';

interface SchoolYear {
  id: string;
  school_id: string;
  name: string;
  start_date: string;
  end_date: string;
  is_active: boolean;
  created_at: string;
}

interface SchoolYearContextType {
  activeYear: SchoolYear | null;
  loading: boolean;
  refreshActiveYear: () => Promise<void>;
}

const SchoolYearContext = createContext<SchoolYearContextType | undefined>(undefined);

export function SchoolYearProvider({ children }: { children: React.ReactNode }) {
  const { user, school } = useAuth();
  const [activeYear, setActiveYear] = useState<SchoolYear | null>(null);
  const [loading, setLoading] = useState(true);

  const loadActiveYear = async () => {
    if (!user) {
      setActiveYear(null);
      setLoading(false);
      return;
    }

    try {
      setLoading(true);

      const params: { p_user_id: string; p_school_id?: string } = {
        p_user_id: user.id,
      };

      if (user.role === 'super_admin' && school?.id) {
        params.p_school_id = school.id;
      }

      const { data, error } = await supabase.rpc('get_active_school_year_details', params);

      if (error) throw error;

      setActiveYear(data);
    } catch (error) {
      console.error('Error loading active school year:', error);
      setActiveYear(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadActiveYear();
  }, [user, school]);

  const refreshActiveYear = async () => {
    await loadActiveYear();
  };

  return (
    <SchoolYearContext.Provider value={{ activeYear, loading, refreshActiveYear }}>
      {children}
    </SchoolYearContext.Provider>
  );
}

export function useSchoolYear() {
  const context = useContext(SchoolYearContext);
  if (context === undefined) {
    throw new Error('useSchoolYear must be used within a SchoolYearProvider');
  }
  return context;
}
