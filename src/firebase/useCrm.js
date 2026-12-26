import { createContext, useContext } from 'react';

export const CrmContext = createContext(null);

export function useCrm() {
  const ctx = useContext(CrmContext);
  if (!ctx) {
    throw new Error('useCrm must be used inside a <CrmProvider>.');
  }
  return ctx;
}
