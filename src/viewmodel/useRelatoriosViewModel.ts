import { useCallback, useMemo, useRef, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import {
  BaseCartao,
  Cartao,
  Categoria,
  RelFiltros,
  Relatorio,
  TipoCategoria,
} from '../model/types';
import { useRecarregarAoMudar, useServicos } from './appContext';

export const CHAVE_BASE_CARTAO = 'relatorio_base_cartao';

export type PeriodoEvolucao = 'diario' | 'semanal' | 'mensal';

export function useRelatoriosViewModel(
  servicosInjetados?: ServicosApp,
  referencia: Date = new Date(),
) {
  const servicos = servicosInjetados ?? useServicos();
  const [ano, setAno] = useState(referencia.getFullYear());
  const [mes, setMes] = useState(referencia.getMonth() + 1);
  const [despesas, setDespesas] = useState(true);
  const [periodo, setPeriodo] = useState<PeriodoEvolucao>('mensal');
  const [filtros, setFiltros] = useState<RelFiltros>({ baseCartao: 'fatura' });
  const [rel, setRel] = useState<Relatorio | null>(null);
  const [cartoes, setCartoes] = useState<Cartao[]>([]);
  const [pais, setPais] = useState<Categoria[]>([]);
  const baseLidaRef = useRef(false);

  const carregar = useCallback(async () => {
    let filtrosAtivos = filtros;
    if (!baseLidaRef.current) {
      const salvo = await servicos.repo.obterPreferencia(CHAVE_BASE_CARTAO);
      const base: BaseCartao = salvo === 'compra' ? 'compra' : 'fatura';
      baseLidaRef.current = true;
      if (base !== filtros.baseCartao) {
        filtrosAtivos = { ...filtros, baseCartao: base };
        setFiltros(filtrosAtivos);
      }
    }
    const [r, listaCartoes, listaPais] = await Promise.all([
      servicos.relatorio.obter(ano, mes, filtrosAtivos),
      servicos.repo.listarCartoes(),
      servicos.repo.listarCategorias(
        despesas ? TipoCategoria.Despesa : TipoCategoria.Receita,
      ),
    ]);
    setRel(r);
    setCartoes(listaCartoes);
    setPais(listaPais);
  }, [servicos, ano, mes, despesas, filtros]);

  useRecarregarAoMudar(servicos, carregar);

  const temFiltro = useMemo(
    () =>
      filtros.categoriaPaiId != null ||
      filtros.subCategoriaId != null ||
      filtros.cartaoId != null ||
      filtros.confirmado != null,
    [filtros],
  );

  const itens = useMemo(
    () => (rel ? (despesas ? rel.despesas : rel.receitas) : []),
    [rel, despesas],
  );

  const total = useMemo(
    () => (rel ? (despesas ? rel.totalDespesas : rel.totalReceitas) : 0),
    [rel, despesas],
  );

  const grafico = useMemo(() => {
    if (!rel) return null;
    const evol = despesas ? rel.evolucaoDespesas : rel.evolucaoReceitas;
    return evol[periodo];
  }, [rel, despesas, periodo]);

  const trocarMes = useCallback((novoAno: number, novoMes: number) => {
    setAno(novoAno);
    setMes(novoMes);
  }, []);

  const definirBaseCartao = useCallback(
    async (escolha: BaseCartao) => {
      if (escolha === filtros.baseCartao) return;
      await servicos.repo.salvarPreferencia(CHAVE_BASE_CARTAO, escolha);
      setFiltros((atual) => ({ ...atual, baseCartao: escolha }));
    },
    [filtros.baseCartao, servicos],
  );

  const definirDespesas = useCallback((valor: boolean) => {
    setDespesas(valor);
    setFiltros((atual) => ({
      ...atual,
      categoriaPaiId: null,
      subCategoriaId: null,
    }));
  }, []);

  return {
    ano,
    mes,
    despesas,
    periodo,
    filtros,
    rel,
    cartoes,
    pais,
    temFiltro,
    itens,
    total,
    grafico,
    carregar,
    trocarMes,
    definirBaseCartao,
    definirDespesas,
    definirPeriodo: setPeriodo,
    definirFiltros: setFiltros,
  };
}
