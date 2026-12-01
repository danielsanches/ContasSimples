import { SqliteDb } from './db';
import { categoriaDeRow, lancamentoDeRow } from './repositorio';
import {
  Categoria,
  Lancamento,
  RelCategoria,
  RelEvolucao,
  RelFiltros,
  RelGrafico,
  RelLancamento,
  RelSerie,
  RelSubItem,
  Relatorio,
  TipoCategoria,
  TipoLancamento,
  criarDataLocal,
  dataEfetiva,
  descricaoExibicao,
  formatarDataIso,
} from './types';

const MESES_ABREV = [
  'Jan',
  'Fev',
  'Mar',
  'Abr',
  'Mai',
  'Jun',
  'Jul',
  'Ago',
  'Set',
  'Out',
  'Nov',
  'Dez',
] as const;

interface Linha {
  l: Lancamento;
  cat: Categoria;
  pai: Categoria | null;
  porCompra: boolean;
  dia: Date;
  paiId: number;
  paiCat: Categoria;
}

function diffDias(a: Date, b: Date): number {
  const utcA = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate());
  const utcB = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate());
  return Math.round((utcA - utcB) / 86_400_000);
}

function somarDias(d: Date, dias: number): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + dias);
}

export class RelatorioServico {
  constructor(public readonly db: SqliteDb) {}

  async obter(
    ano: number,
    mes: number,
    filtros: RelFiltros = { baseCartao: 'fatura' },
  ): Promise<Relatorio> {
    const inicio = criarDataLocal(ano, mes, 1);
    const fim = criarDataLocal(ano, mes + 1, 1);
    const inicioHistorico = new Date(ano, mes - 6, 1);

    const catRows = await this.db.getAll<any>('SELECT * FROM categorias');
    const cats = new Map<number, Categoria>();
    for (const r of catRows) {
      const c = categoriaDeRow(r);
      cats.set(c.id!, c);
    }

    const porCompra = filtros.baseCartao === 'compra';
    const dataSql = porCompra ? 'data' : 'COALESCE(fatura, data)';

    const carregar = async (de: Date): Promise<Linha[]> => {
      const rows = await this.db.getAll<any>(
        `SELECT * FROM lancamentos
         WHERE ${dataSql} >= ? AND ${dataSql} < ? AND categoria_id IS NOT NULL`,
        [formatarDataIso(de), formatarDataIso(fim)],
      );
      const linhas: Linha[] = [];
      for (const m of rows) {
        const l = lancamentoDeRow(m);
        const cat = l.categoriaId != null ? cats.get(l.categoriaId) : undefined;
        if (!cat) continue;
        const pai = cat.paiId != null ? cats.get(cat.paiId) ?? null : null;
        const linha: Linha = {
          l,
          cat,
          pai,
          porCompra,
          dia: porCompra ? l.data : dataEfetiva(l),
          paiId: cat.paiId ?? cat.id!,
          paiCat: pai ?? cat,
        };
        if (this.passa(linha, filtros)) linhas.push(linha);
      }
      return linhas;
    };

    const doMes = await carregar(inicio);
    const historico = await carregar(inicioHistorico);

    const ehDespesa = (x: Linha) =>
      x.l.tipo === TipoLancamento.Despesa && x.cat.tipo === TipoCategoria.Despesa;
    const ehReceita = (x: Linha) =>
      x.l.tipo === TipoLancamento.Receita && x.cat.tipo === TipoCategoria.Receita;

    const despesasMes = doMes.filter(ehDespesa);
    const receitasMes = doMes.filter(ehReceita);
    const totalDespesas = despesasMes.reduce((a, x) => a + x.l.valor, 0);
    const totalReceitas = receitasMes.reduce((a, x) => a + x.l.valor, 0);

    return {
      despesas: this.agrupar(despesasMes, totalDespesas),
      receitas: this.agrupar(receitasMes, totalReceitas),
      totalDespesas,
      totalReceitas,
      saldoLiquido: totalReceitas - totalDespesas,
      evolucaoDespesas: this.evolucao(
        despesasMes,
        historico.filter(ehDespesa),
        inicio,
        fim,
      ),
      evolucaoReceitas: this.evolucao(
        receitasMes,
        historico.filter(ehReceita),
        inicio,
        fim,
      ),
    };
  }

  private passa(x: Linha, f: RelFiltros): boolean {
    if (f.subCategoriaId != null) {
      if (x.l.categoriaId !== f.subCategoriaId) return false;
    } else if (f.categoriaPaiId != null) {
      if (x.l.categoriaId !== f.categoriaPaiId && x.cat.paiId !== f.categoriaPaiId) {
        return false;
      }
    }
    if (f.cartaoId != null && x.l.cartaoId !== f.cartaoId) return false;
    if (f.confirmado != null && x.l.confirmado !== f.confirmado) return false;
    return true;
  }

  private mapear(linhas: Linha[]): RelLancamento[] {
    return [...linhas]
      .sort((a, b) => {
        const c = b.l.valor - a.l.valor;
        return c !== 0 ? c : a.l.descricao.localeCompare(b.l.descricao);
      })
      .map((x) => ({ descricao: descricaoExibicao(x.l), valor: x.l.valor }));
  }

  private agrupar(linhas: Linha[], total: number): RelCategoria[] {
    if (linhas.length === 0) return [];
    const grupos = new Map<number, Linha[]>();
    for (const x of linhas) {
      const lista = grupos.get(x.paiId) ?? [];
      lista.push(x);
      grupos.set(x.paiId, lista);
    }
    return [...grupos.values()]
      .map((g) => this.montarPai(g, total))
      .sort((a, b) => b.valor - a.valor);
  }

  private montarPai(linhas: Linha[], totalGeral: number): RelCategoria {
    const pai = linhas[0].paiCat;
    const valorTotal = linhas.reduce((a, x) => a + x.l.valor, 0);
    const subItens: RelSubItem[] = [];

    const diretos = linhas.filter((x) => x.l.categoriaId === pai.id);
    if (diretos.length > 0) {
      subItens.push({
        nome: `${pai.nome} (categoria pai)`,
        icone: pai.icone,
        cor: pai.cor,
        valor: diretos.reduce((a, x) => a + x.l.valor, 0),
        ehCategoriaPai: true,
        lancamentos: this.mapear(diretos),
      });
    }

    const porSub = new Map<number, Linha[]>();
    for (const x of linhas.filter((x) => x.cat.paiId === pai.id)) {
      const lista = porSub.get(x.cat.id!) ?? [];
      lista.push(x);
      porSub.set(x.cat.id!, lista);
    }
    const ordenadas = [...porSub.values()].sort(
      (a, b) =>
        b.reduce((s, x) => s + x.l.valor, 0) - a.reduce((s, x) => s + x.l.valor, 0),
    );
    for (const grupo of ordenadas) {
      subItens.push({
        id: grupo[0].cat.id,
        nome: grupo[0].cat.nome,
        icone: pai.icone,
        cor: pai.cor,
        valor: grupo.reduce((a, x) => a + x.l.valor, 0),
        ehCategoriaPai: false,
        lancamentos: this.mapear(grupo),
      });
    }

    if (subItens.length === 0) {
      subItens.push({
        nome: pai.nome,
        icone: pai.icone,
        cor: pai.cor,
        valor: valorTotal,
        ehCategoriaPai: true,
        lancamentos: this.mapear(linhas),
      });
    }

    return {
      id: pai.id!,
      nome: pai.nome,
      icone: pai.icone,
      cor: pai.cor,
      valor: valorTotal,
      percentual: totalGeral > 0 ? Math.round((valorTotal / totalGeral) * 10000) / 100 : 0,
      subItens,
    };
  }

  private evolucao(
    doMes: Linha[],
    historico: Linha[],
    inicio: Date,
    fim: Date,
  ): RelEvolucao {
    return {
      diario: this.diario(doMes, inicio, fim),
      semanal: this.semanal(doMes, inicio, fim),
      mensal: this.mensal(historico, inicio),
    };
  }

  private diario(linhas: Linha[], inicio: Date, fim: Date): RelGrafico {
    const dias = diffDias(fim, inicio);
    const labels = Array.from({ length: dias }, (_, i) => String(i + 1).padStart(2, '0'));
    return this.porBuckets(linhas, labels, (x) => {
      const i = diffDias(x.dia, inicio);
      return i >= 0 && i < dias ? i : -1;
    });
  }

  private semanal(linhas: Linha[], inicio: Date, fim: Date): RelGrafico {
    const semanas: [Date, Date][] = [];
    let cursor = inicio;
    while (cursor < fim) {
      let fimSemana = somarDias(cursor, 7);
      if (fimSemana > fim) fimSemana = fim;
      semanas.push([cursor, fimSemana]);
      cursor = fimSemana;
    }
    const dd = (d: Date) => String(d.getDate()).padStart(2, '0');
    const labels = semanas.map(([ini, f], i) =>
      semanas.length <= 4 ? `${dd(ini)}-${dd(somarDias(f, -1))}` : `S${i + 1}`,
    );
    return this.porBuckets(linhas, labels, (x) =>
      semanas.findIndex(([ini, f]) => x.dia >= ini && x.dia < f),
    );
  }

  private mensal(linhas: Linha[], ref: Date): RelGrafico {
    const meses = Array.from(
      { length: 6 },
      (_, i) => new Date(ref.getFullYear(), ref.getMonth() - 5 + i, 1),
    );
    const labels = meses.map((m) => MESES_ABREV[m.getMonth()]);
    return this.porBuckets(linhas, labels, (x) =>
      meses.findIndex(
        (m) => x.dia.getFullYear() === m.getFullYear() && x.dia.getMonth() === m.getMonth(),
      ),
    );
  }

  private porBuckets(
    linhas: Linha[],
    labels: string[],
    indice: (x: Linha) => number,
  ): RelGrafico {
    if (labels.length === 0) return { labels: [], series: [] };

    const porPai = new Map<number, Linha[]>();
    for (const x of linhas) {
      const lista = porPai.get(x.paiId) ?? [];
      lista.push(x);
      porPai.set(x.paiId, lista);
    }

    const top = [...porPai.values()].sort(
      (a, b) =>
        b.reduce((s, x) => s + x.l.valor, 0) - a.reduce((s, x) => s + x.l.valor, 0),
    );

    const series: RelSerie[] = top.slice(0, 8).map((grupo) => {
      const valores = new Array<number>(labels.length).fill(0);
      for (const x of grupo) {
        const i = indice(x);
        if (i >= 0 && i < valores.length) valores[i] += x.l.valor;
      }
      const pai = grupo[0].paiCat;
      return { nome: pai.nome, cor: pai.cor, valores };
    });

    return { labels, series };
  }
}
