import { useCallback, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { Conta } from '../model/types';
import { useRecarregarAoMudar, useServicos } from './appContext';

export function useContasViewModel(servicosInjetados?: ServicosApp) {
  const servicos = servicosInjetados ?? useServicos();
  const [contas, setContas] = useState<Conta[]>([]);
  const [excluiveis, setExcluiveis] = useState<Set<number>>(new Set());

  const carregar = useCallback(async () => {
    const [lista, exc] = await Promise.all([
      servicos.repo.listarContas(true),
      servicos.repo.contasExcluiveis(),
    ]);
    setContas(lista);
    setExcluiveis(exc);
  }, [servicos]);

  useRecarregarAoMudar(servicos, carregar);

  const salvar = useCallback(
    async (conta: Conta) => {
      await servicos.repo.salvarConta(conta);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const alternarArquivada = useCallback(
    async (conta: Conta) => {
      await servicos.repo.definirContaArquivada(conta.id!, !conta.arquivada);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const excluir = useCallback(
    async (conta: Conta) => {
      await servicos.repo.excluirConta(conta.id!);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  return {
    contas,
    excluiveis,
    carregar,
    salvar,
    alternarArquivada,
    excluir,
  };
}
