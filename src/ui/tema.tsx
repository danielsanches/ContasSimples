import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

export type ModoTema = 'system' | 'light' | 'dark';

export interface PaletaTema {
  escuro: boolean;
  primaria: string;
  fundo: string;
  superficie: string;
  superficieSecundaria: string;
  texto: string;
  textoSuave: string;
  borda: string;
  corReceita: string;
  corDespesa: string;
  corPerigo: string;
}

export const TEMA_CLARO: PaletaTema = {
  escuro: false,
  primaria: '#16A34A',
  fundo: '#F4F6F8',
  superficie: '#FFFFFF',
  superficieSecundaria: '#EEF2F5',
  texto: '#0F172A',
  textoSuave: '#64748B',
  borda: '#E2E8F0',
  corReceita: '#16A34A',
  corDespesa: '#DC2626',
  corPerigo: '#B91C1C',
};

export const TEMA_ESCURO: PaletaTema = {
  escuro: true,
  primaria: '#22C55E',
  fundo: '#0B1220',
  superficie: '#111827',
  superficieSecundaria: '#1F2937',
  texto: '#F8FAFC',
  textoSuave: '#94A3B8',
  borda: '#1F2937',
  corReceita: '#4ADE80',
  corDespesa: '#F87171',
  corPerigo: '#EF4444',
};

export interface TemaContexto {
  modo: ModoTema;
  paleta: PaletaTema;
  definirModo: (novo: ModoTema) => Promise<void>;
}

const TemaCtx = createContext<TemaContexto>({
  modo: 'system',
  paleta: TEMA_CLARO,
  definirModo: async () => {},
});

export function TemaProvider({
  modo,
  definirModo,
  children,
}: {
  modo: ModoTema;
  definirModo: (novo: ModoTema) => Promise<void>;
  children: React.ReactNode;
}) {
  const sistema = useColorScheme();
  const escuro = modo === 'dark' || (modo === 'system' && sistema === 'dark');
  const paleta = escuro ? TEMA_ESCURO : TEMA_CLARO;
  return (
    <TemaCtx.Provider value={{ modo, paleta, definirModo }}>
      {children}
    </TemaCtx.Provider>
  );
}

export function useTema(): TemaContexto {
  return useContext(TemaCtx);
}
