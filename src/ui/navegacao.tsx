import React, { createContext, useContext } from 'react';

import { Cartao, Lancamento, TipoLancamento } from '../model/types';

export type AbaPrincipal = 'home' | 'lancamentos' | 'relatorios' | 'mais';

export type TelaEmpilhada =
  | { tipo: 'lancamentoForm'; existente?: Lancamento; tipoLancamento?: TipoLancamento }
  | { tipo: 'cartaoMes'; cartao: Cartao; ano: number; mes: number }
  | { tipo: 'contas' }
  | { tipo: 'cartoes' }
  | { tipo: 'categorias' }
  | { tipo: 'backup' }
  | { tipo: 'perfil' };

export interface NavegacaoApi {
  aba: AbaPrincipal;
  irParaAba: (aba: AbaPrincipal) => void;
  abrir: (tela: TelaEmpilhada) => void;
  voltar: () => void;
}

const NavCtx = createContext<NavegacaoApi | null>(null);

export function NavegacaoProvider({
  valor,
  children,
}: {
  valor: NavegacaoApi;
  children: React.ReactNode;
}) {
  return <NavCtx.Provider value={valor}>{children}</NavCtx.Provider>;
}

export function useNavegacao(): NavegacaoApi {
  const ctx = useContext(NavCtx);
  if (!ctx) throw new Error('useNavegacao deve ser usado dentro de <NavegacaoProvider>.');
  return ctx;
}
