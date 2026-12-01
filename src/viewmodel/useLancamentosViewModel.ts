import { useCallback, useMemo, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import { Cartao, LancamentosMes, separarCartoes } from '../model/types';
import { useRecarregarAoMudar, useServicos } from './appContext';

export function useLancamentosViewModel(
  servicosInjetados?: ServicosApp,
  referencia: Date = new Date(),
) {
  const servicos = servicosInjetados ?? useServicos();
  const [ano, setAno] = useState(referencia.getFullYear());
  const [mes, setMes] = useState(referencia.getMonth() + 1);
  const [filtro, setFiltro] = useState('');
  const [buscando, setBuscando] = useState(false);
  const [dados, setDados] = useState<LancamentosMes | null>(null);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);

  const carregar = useCallback(async () => {
    const [res, listaCartoes] = await Promise.all([
      servicos.repo.listarLancamentos(ano, mes, filtro),
      servicos.repo.listarCartoes(),
    ]);
    setDados(res);
    setCartoes(listaCartoes);
  }, [servicos, ano, mes, filtro]);

  useRecarregarAoMudar(servicos, carregar);

  const separados = useMemo(
    () => separarCartoes(dados?.itens ?? [], cartoes),
    [dados, cartoes],
  );

  const trocarMes = useCallback((novoAno: number, novoMes: number) => {
    setAno(novoAno);
    setMes(novoMes);
  }, []);

  const alternarBusca = useCallback(() => {
    setBuscando((atual) => {
      if (atual) setFiltro('');
      return !atual;
    });
  }, []);

  const alternarPagamento = useCallback(
    async (id: number) => {
      await servicos.repo.alternarPagamento(id);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  const excluir = useCallback(
    async (id: number, proximos = false) => {
      await servicos.repo.excluirLancamento(id, proximos);
      servicos.mudancas.notificar();
    },
    [servicos],
  );

  return {
    ano,
    mes,
    filtro,
    buscando,
    dados,
    cartoes,
    separados,
    carregar,
    trocarMes,
    definirFiltro: setFiltro,
    alternarBusca,
    alternarPagamento,
    excluir,
  };
}
