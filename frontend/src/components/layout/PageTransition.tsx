import React from 'react';

export function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col min-h-0 animate-fade-in">
      {children}
    </div>
  );
}
