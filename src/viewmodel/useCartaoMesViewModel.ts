import { useCallback, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { Cartao, GrupoCartao, criarGrupoCartao } from '../model/types';
import { useRecarregarAoMudar, useServicos } from './appContext';

export function useCartaoMesViewModel(
  cartao: Cartao,
  anoInicial: number,
  mesInicial: number,
  servicosInjetados?: ServicosApp,
) {
  const servicos = servicosInjetados ?? useServicos();
  const [ano, setAno] = useState(anoInicial);
  const [mes, setMes] = useState(mesInicial);
  const [grupo, setGrupo] = useState<GrupoCartao | null>(null);

  const carregar = useCallback(async () => {
    const dados = await servicos.repo.listarLancamentos(ano, mes, null);
    const itens = dados.itens.filter((i) => i.lancamento.cartaoId === cartao.id);
    setGrupo(criarGrupoCartao(cartao, itens));
  }, [servicos, cartao, ano, mes]);

  useRecarregarAoMudar(servicos, carregar);

  const trocarMes = useCallback((novoAno: number, novoMes: number) => {
    setAno(novoAno);
    setMes(novoMes);
  }, []);

  const pagarFatura = useCallback(async (): Promise<number[]> => {
    const ids = await servicos.repo.pagarFaturaDoMes(cartao.id!, ano, mes);
    servicos.mudancas.notificar();
    return ids;
  }, [servicos, cartao.id, ano, mes]);

  const desfazerPagamento = useCallback(
    async (ids: number[]) => {
      await servicos.repo.marcarPendentes(ids);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  return {
    ano,
    mes,
    grupo,
    carregar,
    trocarMes,
    pagarFatura,
    desfazerPagamento,
  };
}
