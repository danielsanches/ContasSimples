export enum TipoLancamento {
  Despesa = 1,
  Receita = 2,
}

export function nomeTipoLancamento(t: TipoLancamento): string {
  return t === TipoLancamento.Despesa ? 'Despesa' : 'Receita';
}

export function tipoLancamentoDeNomeBackup(nome: string): TipoLancamento {
  if (nome === 'Despesa') return TipoLancamento.Despesa;
  if (nome === 'Receita') return TipoLancamento.Receita;
  throw new Error(`Tipo de lançamento desconhecido: ${nome}`);
}

export enum TipoCategoria {
  Despesa = 1,
  Receita = 2,
}

export function nomeTipoCategoria(t: TipoCategoria): string {
  return t === TipoCategoria.Despesa ? 'Despesa' : 'Receita';
}

export function tipoCategoriaDeNomeBackup(nome: string): TipoCategoria {
  if (nome === 'Despesa') return TipoCategoria.Despesa;
  if (nome === 'Receita') return TipoCategoria.Receita;
  throw new Error(`Tipo de categoria desconhecido: ${nome}`);
}

export interface Usuario {
  nomeExibicao: string;
  email: string;
}

export interface Conta {
  id?: number;
  nome: string;
  saldoInicial: number; // centavos
  arquivada: boolean;
}

export interface Cartao {
  id?: number;
  nome: string;
  cor: string;
  arquivado: boolean;
  diaFechamento?: number | null;
  diaVencimento?: number | null;
}

export function cartaoTemFatura(c: Cartao): boolean {
  return c.diaFechamento != null && c.diaVencimento != null;
}

export interface Categoria {
  id?: number;
  nome: string;
  tipo: TipoCategoria;
  icone: string;
  cor: string;
  paiId?: number | null;
  arquivada: boolean;
  ehPadrao: boolean;
  subcategorias?: Categoria[];
}

export interface Lancamento {
  id?: number;
  descricao: string;
  valor: number; // centavos
  data: Date;
  tipo: TipoLancamento;
  contaId?: number | null;
  cartaoId?: number | null;
  categoriaId?: number | null;
  observacao?: string | null;
  confirmado: boolean;
  despesaFixa: boolean;
  parcelas?: number | null;
  parcela?: number | null;
  serie?: number | null;
  fatura?: Date | null;
}

export function copiarLancamento(l: Lancamento): Lancamento {
  return {
    ...l,
    data: new Date(l.data.getFullYear(), l.data.getMonth(), l.data.getDate()),
    fatura: l.fatura
      ? new Date(l.fatura.getFullYear(), l.fatura.getMonth(), l.fatura.getDate())
      : null,
  };
}

export function dataEfetiva(l: Lancamento): Date {
  return l.fatura ?? l.data;
}

export function numeroParcela(l: Lancamento): string | null {
  return l.parcela != null && l.parcelas != null ? `${l.parcela}/${l.parcelas}` : null;
}

export function descricaoExibicao(l: Lancamento): string {
  const n = numeroParcela(l);
  return n == null ? l.descricao : `${l.descricao} (${n})`;
}

const SUFIXO_PARCELA = /^(.*) \((\d+)\/(\d+)\)$/;

/**
 * Separa "Notebook (2/12)" em { descricao: "Notebook", parcela: 2 }, se o total
 * bater com `parcelas`. Sem sufixo válido, devolve a descrição original e null.
 */
export function separarParcela(
  descricao: string,
  parcelas?: number | null,
): { descricao: string; parcela: number | null } {
  const m = SUFIXO_PARCELA.exec(descricao.trim());
  if (!m || parcelas == null || Number.parseInt(m[3], 10) !== parcelas) {
    return { descricao, parcela: null };
  }
  const n = Number.parseInt(m[2], 10);
  if (n < 1 || n > parcelas) return { descricao, parcela: null };
  return { descricao: m[1].trim(), parcela: n };
}

export function criarDataLocal(ano: number, mes: number, dia: number): Date {
  return new Date(ano, mes - 1, dia);
}

export function parseDataIso(iso: string): Date {
  const parte = iso.slice(0, 10);
  const [a, m, d] = parte.split('-').map((x) => Number.parseInt(x, 10));
  return criarDataLocal(a, m, d);
}

export function formatarDataIso(d: Date): string {
  const a = String(d.getFullYear()).padStart(4, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const dia = String(d.getDate()).padStart(2, '0');
  return `${a}-${m}-${dia}`;
}

export function diasNoMes(ano: number, mes: number): number {
  return new Date(ano, mes, 0).getDate();
}

export function inicioDoMes(ano: number, mes: number): Date {
  return criarDataLocal(ano, mes, 1);
}

export function clamp(valor: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, valor));
}

export function somarMeses(d: Date, meses: number): Date {
  const alvo = new Date(d.getFullYear(), d.getMonth() + meses, 1);
  const ano = alvo.getFullYear();
  const mes = alvo.getMonth() + 1;
  const dia = clamp(d.getDate(), 1, diasNoMes(ano, mes));
  return criarDataLocal(ano, mes, dia);
}

/**
 * Vencimento da fatura em que uma compra feita em `data` entra, ou null se o
 * cartão não tem fechamento/vencimento configurados.
 */
export function faturaDe(cartao: Cartao, data: Date): Date | null {
  const fecha = cartao.diaFechamento;
  const vence = cartao.diaVencimento;
  if (fecha == null || vence == null) return null;

  let anoFech = data.getFullYear();
  let mesFech = data.getMonth() + 1;
  if (data.getDate() > clamp(fecha, 1, diasNoMes(anoFech, mesFech))) {
    const prox = new Date(anoFech, mesFech, 1);
    anoFech = prox.getFullYear();
    mesFech = prox.getMonth() + 1;
  }

  let anoVenc = anoFech;
  let mesVenc = mesFech;
  if (vence <= fecha) {
    const prox = new Date(anoFech, mesFech, 1);
    anoVenc = prox.getFullYear();
    mesVenc = prox.getMonth() + 1;
  }

  return criarDataLocal(anoVenc, mesVenc, clamp(vence, 1, diasNoMes(anoVenc, mesVenc)));
}

export function fechamentoDaFatura(cartao: Cartao, vencimento: Date): Date {
  const fecha = cartao.diaFechamento!;
  const vence = cartao.diaVencimento!;
  const alvo =
    vence > fecha
      ? new Date(vencimento.getFullYear(), vencimento.getMonth(), 1)
      : new Date(vencimento.getFullYear(), vencimento.getMonth() - 1, 1);
  const ano = alvo.getFullYear();
  const mes = alvo.getMonth() + 1;
  return criarDataLocal(ano, mes, clamp(fecha, 1, diasNoMes(ano, mes)));
}

export interface LancamentoItem {
  lancamento: Lancamento;
  icone: string;
  cor: string;
  contaNome?: string | null;
  subDescricao?: string | null;
}

export interface GrupoCartao {
  cartao: Cartao;
  itens: LancamentoItem[];
  total: number;
  pendentes: number;
  totalPago: number;
  totalPendente: number;
}

export function criarGrupoCartao(cartao: Cartao, itens: LancamentoItem[]): GrupoCartao {
  const total = itens.reduce((a, i) => a + i.lancamento.valor, 0);
  const pendentes = itens.filter((i) => !i.lancamento.confirmado).length;
  const totalPago = itens
    .filter((i) => i.lancamento.confirmado)
    .reduce((a, i) => a + i.lancamento.valor, 0);
  return {
    cartao,
    itens,
    total,
    pendentes,
    totalPago,
    totalPendente: total - totalPago,
  };
}

export function separarCartoes(
  itens: LancamentoItem[],
  cartoes: Cartao[],
): { cartoes: GrupoCartao[]; outros: LancamentoItem[] } {
  const porCartao = new Map<number, LancamentoItem[]>();
  const outros: LancamentoItem[] = [];
  for (const item of itens) {
    const cid = item.lancamento.cartaoId;
    if (cid != null) {
      const lista = porCartao.get(cid) ?? [];
      lista.push(item);
      porCartao.set(cid, lista);
    } else {
      outros.push(item);
    }
  }
  const mapaCartoes = new Map(cartoes.map((c) => [c.id!, c]));
  const grupos: GrupoCartao[] = [];
  for (const [cid, lista] of porCartao.entries()) {
    const cartao = mapaCartoes.get(cid) ?? {
      id: cid,
      nome: lista[0].subDescricao ?? 'Cartão',
      cor: '#f97316',
      arquivado: false,
    };
    grupos.push(criarGrupoCartao(cartao, lista));
  }
  grupos.sort((a, b) => a.cartao.nome.localeCompare(b.cartao.nome, 'pt-BR'));
  return { cartoes: grupos, outros };
}

export interface ResumoMensal {
  saldoAnterior: number;
  receitaRealizada: number;
  receitaPrevista: number;
  despesaRealizada: number;
  despesaPrevista: number;
  saldo: number;
  previsto: number;
}

export function criarResumoMensal(
  p: Omit<ResumoMensal, 'saldo' | 'previsto'>,
): ResumoMensal {
  return {
    ...p,
    saldo: p.saldoAnterior + p.receitaRealizada - p.despesaRealizada,
    previsto: p.saldoAnterior + p.receitaPrevista - p.despesaPrevista,
  };
}

export interface LancamentosMes {
  itens: LancamentoItem[];
  resumo: ResumoMensal;
}

// ---- Relatórios ----

export interface RelLancamento {
  descricao: string;
  valor: number;
}

export interface RelSubItem {
  id?: number | null;
  nome: string;
  icone: string;
  cor: string;
  valor: number;
  ehCategoriaPai: boolean;
  lancamentos: RelLancamento[];
}

export interface RelCategoria {
  id: number;
  nome: string;
  icone: string;
  cor: string;
  valor: number;
  percentual: number;
  subItens: RelSubItem[];
}

export interface RelSerie {
  nome: string;
  cor: string;
  valores: number[];
}

export interface RelGrafico {
  labels: string[];
  series: RelSerie[];
}

export interface RelEvolucao {
  diario: RelGrafico;
  semanal: RelGrafico;
  mensal: RelGrafico;
}

export type BaseCartao = 'fatura' | 'compra';

export interface RelFiltros {
  baseCartao: BaseCartao;
  categoriaPaiId?: number | null;
  subCategoriaId?: number | null;
  cartaoId?: number | null;
  confirmado?: boolean | null;
}

export interface Relatorio {
  despesas: RelCategoria[];
  receitas: RelCategoria[];
  totalDespesas: number;
  totalReceitas: number;
  saldoLiquido: number;
  evolucaoDespesas: RelEvolucao;
  evolucaoReceitas: RelEvolucao;
}

export const NOMES_MESES = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
] as const;

export function nomeMes(mes: number): string {
  return NOMES_MESES[mes - 1];
}
