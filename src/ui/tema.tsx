import React, { createContext, useContext } from 'react';
import { useColorScheme } from 'react-native';

export type ModoTema = 'system' | 'light' | 'dark';

export const VERDE_MARCA = '#0E9F6E';
export const VERDE_ESCURO = '#065F46';

export interface PaletaTema {
  escuro: boolean;
  primaria: string;
  primariaContainer: string;
  fabFundo: string;
  fabTexto: string;
  segmentoAtivo: string;
  textoSegmentoAtivo: string;
  fundo: string;
  superficie: string;
  superficieSecundaria: string;
  texto: string;
  textoSuave: string;
  borda: string;
  corReceita: string;
  corDespesa: string;
  corPendente: string;
  corPerigo: string;
}

export const TEMA_CLARO: PaletaTema = {
  escuro: false,
  primaria: VERDE_MARCA,
  primariaContainer: '#B7F4D8',
  fabFundo: VERDE_MARCA,
  fabTexto: '#FFFFFF',
  segmentoAtivo: '#CBEFE0',
  textoSegmentoAtivo: VERDE_ESCURO,
  fundo: '#F3F7F5',
  superficie: '#FFFFFF',
  superficieSecundaria: '#F8FAF9',
  texto: '#111A16',
  textoSuave: '#52635B',
  borda: '#D7E2DC',
  corReceita: '#15803D',
  corDespesa: '#DC2626',
  corPendente: '#B45309',
  corPerigo: '#B91C1C',
};

export const TEMA_ESCURO: PaletaTema = {
  escuro: true,
  primaria: VERDE_MARCA,
  primariaContainer: '#005136',
  fabFundo: '#76DAA9',
  fabTexto: '#003824',
  segmentoAtivo: '#2B4237',
  textoSegmentoAtivo: '#E6EFEA',
  fundo: '#0B120F',
  superficie: '#111A16',
  superficieSecundaria: '#16221C',
  texto: '#E6EFEA',
  textoSuave: '#93A39B',
  borda: '#24332C',
  corReceita: '#4ADE80',
  corDespesa: '#F87171',
  corPendente: '#FBBF24',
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
