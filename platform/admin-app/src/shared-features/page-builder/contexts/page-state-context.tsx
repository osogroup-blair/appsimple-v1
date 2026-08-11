import React, { createContext, useContext, useState } from 'react';

type PageStateContextType = {
  state: Record<string, any>;
  setState: React.Dispatch<React.SetStateAction<Record<string, any>>>;
  updateState: (key: string, value: any) => void;
};

export const PageStateContext = createContext<PageStateContextType>({
  state: {},
  setState: () => {},
  updateState: () => {},
});

export const PageStateProvider = ({ children }: { children: React.ReactNode }) => {
  const [state, setState] = useState<Record<string, any>>({});
  
  const updateState = (key: string, value: any) => {
    setState(prev => ({ ...prev, [key]: value }));
  };

  return (
    <PageStateContext.Provider value={{ state, setState, updateState }}>
      {children}
    </PageStateContext.Provider>
  );
};

export const usePageState = () => useContext(PageStateContext);
