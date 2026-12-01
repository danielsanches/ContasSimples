import { useCallback, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { RelCategoria } from '../model/types';
import { useRecarregarAoMudar, useServicos } from './appContext';

export interface HomeState {
  nome: string;
  receitas: number;
  despesas: number;
  gastos: RelCategoria[];
  pronto: boolean;
}

export function useHomeViewModel(
  servicosInjetados?: ServicosApp,
  agora: () => Date = () => new Date(),
) {
  const servicos = servicosInjetados ?? useServicos();
  const [state, setState] = useState<HomeState>({
    nome: '',
    receitas: 0,
    despesas: 0,
    gastos: [],
    pronto: false,
  });

  const carregar = useCallback(async () => {
    const hoje = agora();
    const usuario = await servicos.repo.obterUsuario();
    const { receitas, despesas } = await servicos.repo.totaisMes(
      hoje.getFullYear(),
      hoje.getMonth() + 1,
    );
    const rel = await servicos.relatorio.obter(
      hoje.getFullYear(),
      hoje.getMonth() + 1,
    );
    setState({
      nome: usuario.nomeExibicao,
      receitas,
      despesas,
      gastos: rel.despesas,
      pronto: true,
    });
  }, [servicos, agora]);

  useRecarregarAoMudar(servicos, carregar);

  return {
    ...state,
    carregar,
  };
}
