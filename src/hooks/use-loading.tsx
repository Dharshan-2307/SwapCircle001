'use client';

import {
  createContext,
  useState,
  useContext,
  ReactNode,
  useCallback,
} from 'react';

interface LoadingContextType {
  isLoading: boolean;
  showLoader: (duration?: number) => void;
  hideLoader: () => void;
}

const LoadingContext = createContext<LoadingContextType | undefined>(undefined);

export function LoadingProvider({ children }: { children: ReactNode }) {
  const [isLoading, setIsLoading] = useState(false);

  const showLoader = useCallback((duration?: number) => {
    setIsLoading(true);
    if (duration) {
      setTimeout(() => {
        setIsLoading(false);
      }, duration);
    }
  }, []);

  const hideLoader = useCallback(() => {
    setIsLoading(false);
  }, []);

  return (
    <LoadingContext.Provider value={{ isLoading, showLoader, hideLoader }}>
      {children}
    </LoadingContext.Provider>
  );
}

export function useLoading() {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error('useLoading must be used within a LoadingProvider');
  }
  return context;
}
