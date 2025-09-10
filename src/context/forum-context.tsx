
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface ForumContextType {
  isOpen: boolean;
  setOpen: (open: boolean) => void;
}

const ForumContext = createContext<ForumContextType | undefined>(undefined);

export function useForum() {
  const context = useContext(ForumContext);
  if (!context) {
    throw new Error('useForum must be used within a ForumProvider');
  }
  return context;
}

export function ForumProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);

  const value = {
    isOpen,
    setOpen,
  };

  return <ForumContext.Provider value={value}>{children}</ForumContext.Provider>;
}
