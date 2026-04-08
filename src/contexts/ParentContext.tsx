import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { supabase } from '../lib/supabase';

interface Child {
  id: string;
  first_name: string;
  last_name: string;
}

interface ParentContextType {
  children: Child[];
  selectedChild: Child | null;
  setSelectedChild: (child: Child) => void;
  loading: boolean;
}

const ParentContext = createContext<ParentContextType | undefined>(undefined);

export function ParentProvider({ children: reactChildren }: { children: ReactNode }) {
  const { user } = useAuth();
  const [children, setChildren] = useState<Child[]>([]);
  const [selectedChild, setSelectedChild] = useState<Child | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.role === 'parent') {
      loadChildren();
    } else {
      setLoading(false);
    }
  }, [user]);

  const loadChildren = async () => {
    try {
      setLoading(true);

      const { data: parentStudents } = await supabase
        .from('parent_students')
        .select('student_id')
        .eq('parent_id', user!.id);

      if (!parentStudents || parentStudents.length === 0) {
        setChildren([]);
        setLoading(false);
        return;
      }

      const studentIds = parentStudents.map(ps => ps.student_id);

      const { data: studentsData } = await supabase
        .from('users')
        .select('id, first_name, last_name')
        .in('id', studentIds);

      const childrenList = studentsData?.map((s: any) => ({
        id: s.id,
        first_name: s.first_name,
        last_name: s.last_name
      })) || [];

      setChildren(childrenList);

      if (childrenList.length > 0 && !selectedChild) {
        setSelectedChild(childrenList[0]);
      }
    } catch (error) {
      console.error('Error loading children:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ParentContext.Provider value={{ children, selectedChild, setSelectedChild, loading }}>
      {reactChildren}
    </ParentContext.Provider>
  );
}

export function useParent() {
  const context = useContext(ParentContext);
  if (context === undefined) {
    return {
      children: [],
      selectedChild: null,
      setSelectedChild: () => {},
      loading: false,
    };
  }
  return context;
}
