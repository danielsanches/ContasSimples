import { useCallback, useEffect, useMemo, useState } from 'react';

import { ServicosApp } from '../model/servicos';
import {
  Cartao,
  Categoria,
  Conta,
  Lancamento,
  TipoCategoria,
  TipoLancamento,
  copiarLancamento,
  faturaDe,
  formatarDataIso,
  nomeMes,
  nomeTipoLancamento,
} from '../model/types';
import { useServicos } from './appContext';

export interface FonteLancamento {
  chave: string;
  contaId: number | null;
  cartaoId: number | null;
  cartao: Cartao | null;
  nome: string;
  ehCartao: boolean;
}

export function fonteDeConta(c: Conta): FonteLancamento {
  return {
    chave: `conta:${c.id}`,
    contaId: c.id!,
    cartaoId: null,
    cartao: null,
    nome: c.nome,
    ehCartao: false,
  };
}

export function fonteDeCartao(c: Cartao): FonteLancamento {
  return {
    chave: `cartao:${c.id}`,
    contaId: null,
    cartaoId: c.id!,
    cartao: c,
    nome: c.nome,
    ehCartao: true,
  };
}

export function calcularTextoMesCartao(params: {
  tipo: TipoLancamento;
  cartao: Cartao | null;
  data: Date;
  existente?: Lancamento | null;
}): string | null {
  const { tipo, cartao, data, existente } = params;
  if (tipo !== TipoLancamento.Despesa || !cartao) return null;

  const mantemFatura =
    existente != null &&
    existente.fatura != null &&
    existente.cartaoId === cartao.id &&
    formatarDataIso(existente.data) === formatarDataIso(data);
  const vencimento = mantemFatura ? existente.fatura! : faturaDe(cartao, data);

  if (!vencimento) {
    return `Será lançado em ${nomeMes(data.getMonth() + 1)} de ${data.getFullYear()}`;
  }
  const diaMes = `${String(vencimento.getDate()).padStart(2, '0')}/${String(
    vencimento.getMonth() + 1,
  ).padStart(2, '0')}`;
  return `Será lançado em ${nomeMes(vencimento.getMonth() + 1)} de ${vencimento.getFullYear()} (vencimento ${diaMes})`;
}

export function useLancamentoFormViewModel(
  opcoes: {
    existente?: Lancamento | null;
    tipoInicial?: TipoLancamento;
    servicos?: ServicosApp;
    agora?: () => Date;
  } = {},
) {
  const servicos = opcoes.servicos ?? useServicos();
  const existente = opcoes.existente ?? null;
  const edicao = existente != null;

  const [tipo, setTipoState] = useState<TipoLancamento>(
    existente?.tipo ?? opcoes.tipoInicial ?? TipoLancamento.Despesa,
  );
  const [data, setData] = useState<Date>(
    existente?.data ?? (opcoes.agora ?? (() => new Date()))(),
  );
  const [confirmado, setConfirmado] = useState<boolean>(existente?.confirmado ?? false);
  const [fixa, setFixaState] = useState<boolean>(existente?.despesaFixa ?? false);
  const [parcelado, setParcelado] = useState<boolean>(false);
  const [origem, setOrigem] = useState<string | null>(null);
  const [categoriaId, setCategoriaId] = useState<number | null>(
    existente?.categoriaId ?? null,
  );
  const [fontes, setFontes] = useState<FonteLancamento[]>([]);
  const [categorias, setCategorias] = useState<Categoria[]>([]);
  const [pronto, setPronto] = useState(false);
  const [salvando, setSalvando] = useState(false);

  const tipoInicialEfetivo =
    existente?.tipo ?? opcoes.tipoInicial ?? TipoLancamento.Despesa;

  useEffect(() => {
    let ativo = true;
    (async () => {
      const [contas, cartoes, cats] = await Promise.all([
        servicos.repo.listarContas(),
        servicos.repo.listarCartoes(false),
        servicos.repo.listarTodasCategoriasAtivas(),
      ]);
      const todasFontes = [...contas.map(fonteDeConta), ...cartoes.map(fonteDeCartao)];
      let origemInicial: string | null = null;
      if (existente) {
        origemInicial =
          existente.cartaoId != null
            ? `cartao:${existente.cartaoId}`
            : existente.contaId != null
              ? `conta:${existente.contaId}`
              : null;
      } else if (tipoInicialEfetivo === TipoLancamento.Despesa) {
        const pref = await servicos.repo.formaPagamentoDespesaPreferida();
        origemInicial =
          pref.cartaoId != null
            ? `cartao:${pref.cartaoId}`
            : pref.contaId != null
              ? `conta:${pref.contaId}`
              : null;
      }
      const elegiveis =
        tipoInicialEfetivo === TipoLancamento.Receita
          ? todasFontes.filter((f) => !f.ehCartao)
          : todasFontes;
      origemInicial ??= elegiveis[0]?.chave ?? null;

      if (!ativo) return;
      setFontes(todasFontes);
      setCategorias(cats);
      setOrigem(origemInicial);
      setPronto(true);
    })();
    return () => {
      ativo = false;
    };
  }, [servicos, existente, tipoInicialEfetivo]);

  const fontesOrigem = useMemo(
    () => (tipo === TipoLancamento.Receita ? fontes.filter((f) => !f.ehCartao) : fontes),
    [fontes, tipo],
  );

  const categoriasDoTipo = useMemo(() => {
    const tipoCat =
      tipo === TipoLancamento.Receita ? TipoCategoria.Receita : TipoCategoria.Despesa;
    const doTipo = categorias.filter((c) => c.tipo === tipoCat);
    const pais = doTipo.filter((c) => c.paiId == null);
    const ordenadas: Categoria[] = [];
    for (const pai of pais) {
      ordenadas.push(pai);
      ordenadas.push(...doTipo.filter((c) => c.paiId === pai.id));
    }
    return ordenadas;
  }, [categorias, tipo]);

  const fonteAtual = useMemo(
    () => fontes.find((f) => f.chave === origem) ?? null,
    [fontes, origem],
  );

  const textoMesCartao = useMemo(
    () =>
      calcularTextoMesCartao({
        tipo,
        cartao: fonteAtual?.cartao ?? null,
        data,
        existente,
      }),
    [tipo, fonteAtual, data, existente],
  );

  const titulo = `${edicao ? 'Editar' : 'Nova'} ${nomeTipoLancamento(tipo).toLowerCase()}`;

  const definirTipo = useCallback(
    (novo: TipoLancamento) => {
      setTipoState(novo);
      if (novo === TipoLancamento.Despesa) setConfirmado(false);
      setCategoriaId(null);
      const elegiveis =
        novo === TipoLancamento.Receita ? fontes.filter((f) => !f.ehCartao) : fontes;
      if (!elegiveis.some((f) => f.chave === origem)) {
        setOrigem(elegiveis[0]?.chave ?? null);
      }
    },
    [fontes, origem],
  );

  const definirFixa = useCallback((valor: boolean) => {
    setFixaState(valor);
    if (valor) setParcelado(false);
  }, []);

  const precisaPerguntarEscopo = useCallback(async () => {
    if (!edicao || existente?.id == null) return false;
    return servicos.repo.temOcorrenciasPosteriores(existente.id);
  }, [edicao, existente, servicos]);

  const salvar = useCallback(
    async (entrada: {
      descricao: string;
      valorCentavos: number;
      observacao?: string;
      parcelas?: number | null;
      proximos?: boolean;
      criarOutra?: boolean;
    }) => {
      const obs = entrada.observacao?.trim() ?? '';
      const base: Lancamento = existente
        ? copiarLancamento(existente)
        : {
            descricao: '',
            valor: 0,
            data,
            tipo,
            confirmado,
            despesaFixa: fixa,
          };

      base.descricao = entrada.descricao.trim();
      base.valor = entrada.valorCentavos;
      base.data = new Date(data.getFullYear(), data.getMonth(), data.getDate());
      base.tipo = tipo;
      base.contaId = fonteAtual?.contaId ?? null;
      base.cartaoId = fonteAtual?.cartaoId ?? null;
      base.categoriaId = categoriaId;
      base.observacao = obs.length === 0 ? null : obs;
      base.confirmado = confirmado;
      base.despesaFixa = fixa;
      base.parcelas = edicao
        ? existente!.parcelas
        : parcelado && !fixa
          ? (entrada.parcelas ?? null)
          : null;

      setSalvando(true);
      try {
        await servicos.repo.salvarLancamento(base, entrada.proximos ?? false);
        servicos.mudancas.notificar();
        if (entrada.criarOutra) setConfirmado(false);
      } finally {
        setSalvando(false);
      }
    },
    [
      existente,
      data,
      tipo,
      confirmado,
      fixa,
      fonteAtual,
      categoriaId,
      edicao,
      parcelado,
      servicos,
    ],
  );

  return {
    edicao,
    titulo,
    tipo,
    data,
    confirmado,
    fixa,
    parcelado,
    origem,
    categoriaId,
    fontesOrigem,
    categoriasDoTipo,
    textoMesCartao,
    pronto,
    salvando,
    definirTipo,
    definirData: setData,
    definirOrigem: setOrigem,
    definirCategoria: setCategoriaId,
    definirConfirmado: setConfirmado,
    definirFixa,
    definirParcelado: setParcelado,
    precisaPerguntarEscopo,
    salvar,
  };
}
