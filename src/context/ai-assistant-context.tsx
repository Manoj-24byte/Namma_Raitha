
'use client';

import React, { createContext, useContext, useState, ReactNode } from 'react';

interface AIAssistantContextType {
  isOpen: boolean;
  setOpen: (open: boolean) => void;
}

const AIAssistantContext = createContext<AIAssistantContextType | undefined>(undefined);

export function useAIAssistant() {
  const context = useContext(AIAssistantContext);
  if (!context) {
    throw new Error('useAIAssistant must be used within an AIAssistantProvider');
  }
  return context;
}

export function AIAssistantProvider({ children }: { children: ReactNode }) {
  const [isOpen, setOpen] = useState(false);

  const value = {
    isOpen,
    setOpen,
  };

  return <AIAssistantContext.Provider value={value}>{children}</AIAssistantContext.Provider>;
}
