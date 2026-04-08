import React from 'react';
import { ChevronDown, Users } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useParent } from '../contexts/ParentContext';

export default function ChildSelector() {
  const { user } = useAuth();
  const { children, selectedChild, setSelectedChild, loading } = useParent();

  if (user?.role !== 'parent') {
    return null;
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-sm px-4 py-2">
        <span className="text-sm text-gray-500">Chargement...</span>
      </div>
    );
  }

  if (children.length === 0) {
    return null;
  }

  if (children.length === 1) {
    return (
      <div className="bg-white rounded-lg shadow-sm px-4 py-2 flex items-center space-x-2 rtl:space-x-reverse border border-gray-200">
        <Users className="w-5 h-5 text-blue-600" />
        <span className="font-medium text-gray-900">
          {selectedChild?.first_name} {selectedChild?.last_name}
        </span>
      </div>
    );
  }

  return (
    <div className="relative">
      <select
        value={selectedChild?.id || ''}
        onChange={(e) => {
          const child = children.find(c => c.id === e.target.value);
          if (child) setSelectedChild(child);
        }}
        className="appearance-none bg-white rounded-lg shadow-sm pl-10 pr-10 py-2 font-medium text-gray-900 border border-gray-200 focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer hover:border-blue-300 transition-colors"
      >
        {children.map((child) => (
          <option key={child.id} value={child.id}>
            {child.first_name} {child.last_name}
          </option>
        ))}
      </select>
      <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-blue-600 pointer-events-none" />
      <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-500 pointer-events-none" />
    </div>
  );
}
