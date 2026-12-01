import { useCallback, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { Cartao } from '../model/types';
import { useRecarregarAoMudar, useServicos } from './appContext';

export function useCartoesViewModel(servicosInjetados?: ServicosApp) {
  const servicos = servicosInjetados ?? useServicos();
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [excluiveis, setExcluiveis] = useState<Set<number>>(new Set());

  const carregar = useCallback(async () => {
    const [lista, exc] = await Promise.all([
      servicos.repo.listarCartoes(true),
      servicos.repo.cartoesExcluiveis(),
    ]);
    setCartoes(lista);
    setExcluiveis(exc);
  }, [servicos]);

  useRecarregarAoMudar(servicos, carregar);

  const salvar = useCallback(
    async (cartao: Cartao) => {
      await servicos.repo.salvarCartao(cartao);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const alternarArquivado = useCallback(
    async (cartao: Cartao) => {
      await servicos.repo.definirCartaoArquivado(cartao.id!, !cartao.arquivado);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const excluir = useCallback(
    async (cartao: Cartao) => {
      await servicos.repo.excluirCartao(cartao.id!);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  return {
    cartoes,
    excluiveis,
    carregar,
    salvar,
    alternarArquivado,
    excluir,
  };
}
