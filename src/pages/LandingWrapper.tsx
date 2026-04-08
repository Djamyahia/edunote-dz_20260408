import React from 'react';
import LandingHeader from '../components/LandingHeader';

interface LandingWrapperProps {
  children: React.ReactNode;
}

export default function LandingWrapper({ children }: LandingWrapperProps) {
  return (
    <div className="min-h-screen bg-white">
      <LandingHeader />
      <main>
        {children}
      </main>
    </div>
  );
}
