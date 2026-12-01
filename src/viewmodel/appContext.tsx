import React, { createContext, useContext, useEffect } from 'react';

import { ServicosApp } from '../model/servicos';

const AppContext = createContext<ServicosApp | null>(null);

export function AppProvider({
  servicos,
  children,
}: {
  servicos: ServicosApp;
  children: React.ReactNode;
}) {
  return <AppContext.Provider value={servicos}>{children}</AppContext.Provider>;
}

export function useServicos(): ServicosApp {
  const ctx = useContext(AppContext);
  if (!ctx) {
    throw new Error('useServicos deve ser usado dentro de <AppProvider>.');
  }
  return ctx;
}

export function useRecarregarAoMudar(
  servicos: ServicosApp,
  carregar: () => Promise<void> | void,
): void {
  useEffect(() => {
    void carregar();
    return servicos.mudancas.assinar(() => {
      void carregar();
    });
  }, [servicos, carregar]);
}
