import { NOMES_CATEGORIAS_PADRAO } from './banco';
import { SqliteDb } from './db';
import {
  Cartao,
  Categoria,
  Conta,
  Lancamento,
  LancamentoItem,
  LancamentosMes,
  ResumoMensal,
  TipoCategoria,
  TipoLancamento,
  Usuario,
  copiarLancamento,
  criarDataLocal,
  criarResumoMensal,
  dataEfetiva,
  diasNoMes,
  faturaDe,
  formatarDataIso,
  inicioDoMes,
  parseDataIso,
  somarMeses,
} from './types';

export class RegraNegocioError extends Error {
  constructor(public readonly mensagem: string) {
    super(mensagem);
    this.name = 'RegraNegocioError';
  }
}

const MESES_RECORRENCIA_FIXA = 24;

interface ContaRow {
  id: number;
  nome: string;
  saldo_inicial: number;
  arquivada: number;
}

interface CartaoRow {
  id: number;
  nome: string;
  cor: string;
  arquivado: number;
  dia_fechamento: number | null;
  dia_vencimento: number | null;
}

interface CategoriaRow {
  id: number;
  nome: string;
  tipo: number;
  icone: string;
  cor: string;
  pai_id: number | null;
  arquivada: number;
  eh_padrao: number;
}

interface LancamentoRow {
  id: number;
  descricao: string;
  valor: number;
  data: string;
  tipo: number;
  conta_id: number | null;
  cartao_id: number | null;
  categoria_id: number | null;
  observacao: string | null;
  confirmado: number;
  despesa_fixa: number;
  parcelas: number | null;
  parcela: number | null;
  serie: number | null;
  fatura: string | null;
}

export function contaDeRow(r: ContaRow): Conta {
  return {
    id: r.id,
    nome: r.nome,
    saldoInicial: r.saldo_inicial,
    arquivada: r.arquivada === 1,
  };
}

export function cartaoDeRow(r: CartaoRow): Cartao {
  return {
    id: r.id,
    nome: r.nome,
    cor: r.cor,
    arquivado: r.arquivado === 1,
    diaFechamento: r.dia_fechamento,
    diaVencimento: r.dia_vencimento,
  };
}

export function categoriaDeRow(r: CategoriaRow): Categoria {
  return {
    id: r.id,
    nome: r.nome,
    tipo: r.tipo as TipoCategoria,
    icone: r.icone,
    cor: r.cor,
    paiId: r.pai_id,
    arquivada: r.arquivada === 1,
    ehPadrao: r.eh_padrao === 1,
    subcategorias: [],
  };
}

export function lancamentoDeRow(r: LancamentoRow): Lancamento {
  return {
    id: r.id,
    descricao: r.descricao,
    valor: r.valor,
    data: parseDataIso(r.data),
    tipo: r.tipo as TipoLancamento,
    contaId: r.conta_id,
    cartaoId: r.cartao_id,
    categoriaId: r.categoria_id,
    observacao: r.observacao,
    confirmado: r.confirmado === 1,
    despesaFixa: r.despesa_fixa === 1,
    parcelas: r.parcelas,
    parcela: r.parcela,
    serie: r.serie,
    fatura: r.fatura == null ? null : parseDataIso(r.fatura),
  };
}

function indiceMes(d: Date): number {
  return d.getFullYear() * 12 + d.getMonth();
}

function dataNoMes(indice: number, dia: number): Date {
  const ano = Math.floor(indice / 12);
  const mes = (indice % 12) + 1;
  const ultimo = diasNoMes(ano, mes);
  return criarDataLocal(ano, mes, Math.min(dia, ultimo));
}

function chaveMes(d: Date): string {
  return `${String(d.getFullYear()).padStart(4, '0')}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export class Repositorio {
  constructor(public readonly db: SqliteDb) {}

  // ---------- Usuário ----------

  async obterUsuario(): Promise<Usuario> {
    const r = await this.db.getFirst<{ nome_exibicao: string; email: string }>(
      'SELECT nome_exibicao, email FROM usuario LIMIT 1',
    );
    return {
      nomeExibicao: r?.nome_exibicao ?? 'Usuário',
      email: r?.email ?? '',
    };
  }

  async salvarUsuario(u: Usuario): Promise<void> {
    await this.db.run(
      'UPDATE usuario SET nome_exibicao = ?, email = ? WHERE id = 1',
      [u.nomeExibicao.trim(), u.email.trim()],
    );
  }

  // ---------- Preferências ----------

  async obterPreferencia(chave: string): Promise<string | null> {
    const r = await this.db.getFirst<{ valor: string }>(
      'SELECT valor FROM preferencias WHERE chave = ?',
      [chave],
    );
    return r?.valor ?? null;
  }

  async salvarPreferencia(chave: string, valor: string): Promise<void> {
    await this.db.run(
      'INSERT OR REPLACE INTO preferencias (chave, valor) VALUES (?, ?)',
      [chave, valor],
    );
  }

  // ---------- Contas ----------

  async listarContas(incluirArquivadas = false): Promise<Conta[]> {
    const where = incluirArquivadas ? '' : 'WHERE arquivada = 0';
    const rows = await this.db.getAll<ContaRow>(
      `SELECT * FROM contas ${where} ORDER BY arquivada, nome COLLATE NOCASE`,
    );
    return rows.map(contaDeRow);
  }

  async salvarConta(c: Conta): Promise<void> {
    if (c.id == null) {
      await this.db.run(
        'INSERT INTO contas (nome, saldo_inicial, arquivada) VALUES (?, ?, ?)',
        [c.nome, c.saldoInicial, c.arquivada ? 1 : 0],
      );
    } else {
      await this.db.run(
        'UPDATE contas SET nome = ?, saldo_inicial = ? WHERE id = ?',
        [c.nome, c.saldoInicial, c.id],
      );
    }
  }

  async definirContaArquivada(id: number, arquivada: boolean): Promise<void> {
    await this.db.run('UPDATE contas SET arquivada = ? WHERE id = ?', [
      arquivada ? 1 : 0,
      id,
    ]);
  }

  async excluirConta(id: number): Promise<void> {
    const emUso = await this.db.getFirst(
      'SELECT 1 FROM lancamentos WHERE conta_id = ? LIMIT 1',
      [id],
    );
    if (emUso) {
      throw new RegraNegocioError(
        'Não é possível excluir: conta já utilizada em lançamentos.',
      );
    }
    await this.db.run('DELETE FROM contas WHERE id = ?', [id]);
  }

  async contasExcluiveis(): Promise<Set<number>> {
    const rows = await this.db.getAll<{ id: number }>(
      `SELECT id FROM contas c WHERE NOT EXISTS (
        SELECT 1 FROM lancamentos l WHERE l.conta_id = c.id
      )`,
    );
    return new Set(rows.map((r) => r.id));
  }

  // ---------- Cartões ----------

  async listarCartoes(incluirArquivados = true): Promise<Cartao[]> {
    const where = incluirArquivados ? '' : 'WHERE arquivado = 0';
    const rows = await this.db.getAll<CartaoRow>(
      `SELECT * FROM cartoes ${where} ORDER BY arquivado, nome COLLATE NOCASE`,
    );
    return rows.map(cartaoDeRow);
  }

  async salvarCartao(c: Cartao): Promise<void> {
    if (c.id == null) {
      await this.db.run(
        `INSERT INTO cartoes (nome, cor, arquivado, dia_fechamento, dia_vencimento)
         VALUES (?, ?, ?, ?, ?)`,
        [
          c.nome,
          c.cor,
          c.arquivado ? 1 : 0,
          c.diaFechamento ?? null,
          c.diaVencimento ?? null,
        ],
      );
    } else {
      await this.db.run(
        `UPDATE cartoes
         SET nome = ?, cor = ?, dia_fechamento = ?, dia_vencimento = ?
         WHERE id = ?`,
        [
          c.nome,
          c.cor,
          c.diaFechamento ?? null,
          c.diaVencimento ?? null,
          c.id,
        ],
      );
    }
  }

  async definirCartaoArquivado(id: number, arquivado: boolean): Promise<void> {
    await this.db.run('UPDATE cartoes SET arquivado = ? WHERE id = ?', [
      arquivado ? 1 : 0,
      id,
    ]);
  }

  async excluirCartao(id: number): Promise<void> {
    const emUso = await this.db.getFirst(
      'SELECT 1 FROM lancamentos WHERE cartao_id = ? LIMIT 1',
      [id],
    );
    if (emUso) {
      throw new RegraNegocioError(
        'Não é possível excluir: cartão já utilizado em lançamentos.',
      );
    }
    await this.db.run('DELETE FROM cartoes WHERE id = ?', [id]);
  }

  async cartoesExcluiveis(): Promise<Set<number>> {
    const rows = await this.db.getAll<{ id: number }>(
      `SELECT id FROM cartoes c WHERE NOT EXISTS (
        SELECT 1 FROM lancamentos l WHERE l.cartao_id = c.id
      )`,
    );
    return new Set(rows.map((r) => r.id));
  }

  // ---------- Categorias ----------

  async listarCategorias(tipo: TipoCategoria): Promise<Categoria[]> {
    const rows = await this.db.getAll<CategoriaRow>(
      'SELECT * FROM categorias WHERE arquivada = 0 AND tipo = ? ORDER BY nome COLLATE NOCASE',
      [tipo],
    );
    const todas = rows.map(categoriaDeRow);
    const pais = todas.filter((c) => c.paiId == null);
    for (const pai of pais) {
      pai.subcategorias = todas.filter((c) => c.paiId === pai.id);
    }
    return pais;
  }

  async listarTodasCategoriasAtivas(): Promise<Categoria[]> {
    const rows = await this.db.getAll<CategoriaRow>(
      'SELECT * FROM categorias WHERE arquivada = 0 ORDER BY nome COLLATE NOCASE',
    );
    return rows.map(categoriaDeRow);
  }

  async listarCategoriasArquivadas(tipo: TipoCategoria): Promise<Categoria[]> {
    const rows = await this.db.getAll<CategoriaRow>(
      'SELECT * FROM categorias WHERE arquivada = 1 AND tipo = ? ORDER BY nome COLLATE NOCASE',
      [tipo],
    );
    return rows.map(categoriaDeRow);
  }

  async salvarCategoria(c: Categoria): Promise<void> {
    if (c.id == null) {
      await this.db.run(
        `INSERT INTO categorias (nome, tipo, icone, cor, pai_id, arquivada, eh_padrao)
         VALUES (?, ?, ?, ?, ?, ?, 0)`,
        [c.nome, c.tipo, c.icone, c.cor, c.paiId ?? null, c.arquivada ? 1 : 0],
      );
    } else {
      await this.db.run(
        'UPDATE categorias SET nome = ?, icone = ?, cor = ? WHERE id = ?',
        [c.nome, c.icone, c.cor, c.id],
      );
    }
  }

  async arquivarCategoria(id: number): Promise<void> {
    await this.db.run('UPDATE categorias SET arquivada = 1 WHERE id = ?', [id]);
  }

  async reativarCategoria(id: number): Promise<void> {
    const row = await this.db.getFirst<{ a: number; pa: number | null }>(
      `SELECT c.arquivada AS a, p.arquivada AS pa FROM categorias c
       LEFT JOIN categorias p ON p.id = c.pai_id WHERE c.id = ?`,
      [id],
    );
    if (!row) throw new RegraNegocioError('Categoria não encontrada.');
    if (row.pa === 1) {
      throw new RegraNegocioError(
        'Reative a categoria principal antes de reativar esta sub-categoria.',
      );
    }
    await this.db.run('UPDATE categorias SET arquivada = 0 WHERE id = ?', [id]);
  }

  async excluirCategoria(id: number): Promise<void> {
    const row = await this.db.getFirst<CategoriaRow>(
      'SELECT * FROM categorias WHERE id = ?',
      [id],
    );
    if (!row) throw new RegraNegocioError('Categoria não encontrada.');
    const cat = categoriaDeRow(row);
    if (cat.ehPadrao || NOMES_CATEGORIAS_PADRAO.has(cat.nome)) {
      throw new RegraNegocioError(
        'Categorias padrão do sistema não podem ser excluídas.',
      );
    }
    const emUso = await this.db.getFirst(
      'SELECT 1 FROM lancamentos WHERE categoria_id = ? LIMIT 1',
      [id],
    );
    if (emUso) {
      throw new RegraNegocioError(
        'Não é possível excluir: categoria já utilizada em lançamentos.',
      );
    }
    const subs = await this.db.getFirst(
      'SELECT 1 FROM categorias WHERE pai_id = ? LIMIT 1',
      [id],
    );
    if (subs) {
      throw new RegraNegocioError(
        'Exclua as sub-categorias antes de excluir esta categoria.',
      );
    }
    await this.db.run('DELETE FROM categorias WHERE id = ?', [id]);
  }

  async categoriasExcluiveis(): Promise<Set<number>> {
    const rows = await this.db.getAll<{ id: number; nome: string; eh_padrao: number }>(
      `SELECT c.id, c.nome, c.eh_padrao FROM categorias c
       WHERE NOT EXISTS (SELECT 1 FROM lancamentos l WHERE l.categoria_id = c.id)
         AND NOT EXISTS (SELECT 1 FROM categorias s WHERE s.pai_id = c.id)`,
    );
    return new Set(
      rows
        .filter((e) => e.eh_padrao !== 1 && !NOMES_CATEGORIAS_PADRAO.has(e.nome))
        .map((e) => e.id),
    );
  }

  // ---------- Lançamentos ----------

  async totaisMes(ano: number, mes: number): Promise<{ receitas: number; despesas: number }> {
    await this.garantirRecorrenciasFixasNoMes(ano, mes);
    const ini = inicioDoMes(ano, mes);
    const fim = inicioDoMes(ano, mes + 1);
    const rows = await this.db.getAll<{ tipo: number; total: number }>(
      `SELECT tipo, SUM(valor) AS total FROM lancamentos
       WHERE COALESCE(fatura, data) >= ? AND COALESCE(fatura, data) < ?
       GROUP BY tipo`,
      [formatarDataIso(ini), formatarDataIso(fim)],
    );
    const soma = (t: TipoLancamento) =>
      rows.filter((r) => r.tipo === t).reduce((a, r) => a + r.total, 0);
    return {
      receitas: soma(TipoLancamento.Receita),
      despesas: soma(TipoLancamento.Despesa),
    };
  }

  async listarLancamentos(
    ano: number,
    mes: number,
    filtro?: string | null,
  ): Promise<LancamentosMes> {
    const ini = inicioDoMes(ano, mes);
    const fim = inicioDoMes(ano, mes + 1);
    await this.garantirRecorrenciasFixasNoMes(ano, mes);

    const rows = await this.db.getAll<
      LancamentoRow & {
        cat_nome: string | null;
        cat_icone: string | null;
        cat_cor: string | null;
        conta_nome: string | null;
        cartao_nome: string | null;
      }
    >(
      `SELECT l.*,
         c.nome AS cat_nome, c.icone AS cat_icone, c.cor AS cat_cor,
         co.nome AS conta_nome, ca.nome AS cartao_nome
       FROM lancamentos l
       LEFT JOIN categorias c ON c.id = l.categoria_id
       LEFT JOIN contas co ON co.id = l.conta_id
       LEFT JOIN cartoes ca ON ca.id = l.cartao_id
       WHERE COALESCE(l.fatura, l.data) >= ? AND COALESCE(l.fatura, l.data) < ?
       ORDER BY l.data ASC, l.id ASC`,
      [formatarDataIso(ini), formatarDataIso(fim)],
    );

    const termo = filtro?.trim().toLowerCase() ?? '';
    const itens: LancamentoItem[] = [];
    for (const m of rows) {
      const l = lancamentoDeRow(m);
      if (termo.length > 0) {
        const bate =
          l.descricao.toLowerCase().includes(termo) ||
          (m.cat_nome?.toLowerCase().includes(termo) ?? false) ||
          (m.conta_nome?.toLowerCase().includes(termo) ?? false) ||
          (m.cartao_nome?.toLowerCase().includes(termo) ?? false);
        if (!bate) continue;
      }
      itens.push({
        lancamento: l,
        icone: m.cat_icone ?? 'bi-arrow-left-right',
        cor: m.cat_cor ?? '#64748b',
        contaNome: m.conta_nome ?? m.cartao_nome,
        subDescricao: m.cartao_nome,
      });
    }

    return {
      itens,
      resumo: await this.calcularResumo(ini, fim),
    };
  }

  private async calcularResumo(ini: Date, fim: Date): Promise<ResumoMensal> {
    const ant = await this.db.getFirst<{ s: number }>(
      `SELECT COALESCE(SUM(CASE tipo WHEN 2 THEN valor WHEN 1 THEN -valor ELSE 0 END), 0) AS s
       FROM lancamentos WHERE COALESCE(fatura, data) < ?`,
      [formatarDataIso(ini)],
    );
    const mes = await this.db.getAll<{ tipo: number; confirmado: number; total: number }>(
      `SELECT tipo, confirmado, SUM(valor) AS total FROM lancamentos
       WHERE COALESCE(fatura, data) >= ? AND COALESCE(fatura, data) < ?
       GROUP BY tipo, confirmado`,
      [formatarDataIso(ini), formatarDataIso(fim)],
    );

    const soma = (t: TipoLancamento, apenasConfirmados: boolean) =>
      mes
        .filter((e) => e.tipo === t && (!apenasConfirmados || e.confirmado === 1))
        .reduce((a, e) => a + e.total, 0);

    return criarResumoMensal({
      saldoAnterior: ant?.s ?? 0,
      receitaRealizada: soma(TipoLancamento.Receita, true),
      receitaPrevista: soma(TipoLancamento.Receita, false),
      despesaRealizada: soma(TipoLancamento.Despesa, true),
      despesaPrevista: soma(TipoLancamento.Despesa, false),
    });
  }

  async obterLancamento(id: number): Promise<Lancamento | null> {
    const r = await this.db.getFirst<LancamentoRow>(
      'SELECT * FROM lancamentos WHERE id = ?',
      [id],
    );
    return r ? lancamentoDeRow(r) : null;
  }

  async formaPagamentoDespesaPreferida(
    agora: Date = new Date(),
  ): Promise<{ contaId: number | null; cartaoId: number | null }> {
    const atual = criarDataLocal(agora.getFullYear(), agora.getMonth() + 1, 1);
    const anterior = criarDataLocal(agora.getFullYear(), agora.getMonth(), 1);
    const pref = await this.formaMaisUsada(anterior, atual);
    if (pref.contaId != null || pref.cartaoId != null) return pref;
    return this.formaMaisUsada(
      atual,
      criarDataLocal(agora.getFullYear(), agora.getMonth() + 2, 1),
    );
  }

  private async formaMaisUsada(
    ini: Date,
    fim: Date,
  ): Promise<{ contaId: number | null; cartaoId: number | null }> {
    const args = [formatarDataIso(ini), formatarDataIso(fim)];
    const conta = await this.db.getFirst<{ id: number; n: number }>(
      `SELECT conta_id AS id, COUNT(*) AS n FROM lancamentos
       WHERE tipo = 1 AND data >= ? AND data < ? AND conta_id IS NOT NULL
       GROUP BY conta_id ORDER BY n DESC, conta_id DESC LIMIT 1`,
      args,
    );
    const cartao = await this.db.getFirst<{ id: number; n: number }>(
      `SELECT cartao_id AS id, COUNT(*) AS n FROM lancamentos
       WHERE tipo = 1 AND data >= ? AND data < ? AND cartao_id IS NOT NULL
       GROUP BY cartao_id ORDER BY n DESC, cartao_id DESC LIMIT 1`,
      args,
    );
    if (!conta && !cartao) return { contaId: null, cartaoId: null };

    if (!cartao || (conta && conta.n >= cartao.n)) {
      const ok = await this.db.getFirst(
        'SELECT 1 FROM contas WHERE id = ? AND arquivada = 0',
        [conta!.id],
      );
      return ok ? { contaId: conta!.id, cartaoId: null } : { contaId: null, cartaoId: null };
    }
    const ok = await this.db.getFirst(
      'SELECT 1 FROM cartoes WHERE id = ? AND arquivado = 0',
      [cartao.id],
    );
    return ok ? { contaId: null, cartaoId: cartao.id } : { contaId: null, cartaoId: null };
  }

  private async cartoesPorId(): Promise<Map<number, Cartao>> {
    const rows = await this.db.getAll<CartaoRow>('SELECT * FROM cartoes');
    return new Map(rows.map((r) => [r.id, cartaoDeRow(r)]));
  }

  private definirFatura(l: Lancamento, cartoes: Map<number, Cartao>): void {
    const cartao = l.cartaoId == null ? null : cartoes.get(l.cartaoId) ?? null;
    l.fatura = cartao ? faturaDe(cartao, l.data) : null;
  }

  private normalizarPagamento(l: Lancamento): Lancamento {
    if (l.tipo === TipoLancamento.Despesa) {
      if (l.cartaoId != null) {
        l.contaId = null;
      } else {
        l.cartaoId = null;
      }
    } else if (l.tipo === TipoLancamento.Receita) {
      l.cartaoId = null;
    }
    return l;
  }

  private valorDaParcela(total: number, numero: number, qtd: number): number {
    const base = Math.round(total / qtd);
    return numero < qtd ? base : total - base * (qtd - 1);
  }

  private async posteriores(ref: Lancamento): Promise<Lancamento[]> {
    if (ref.id == null || ref.serie == null) return [];
    const rows =
      ref.parcela != null
        ? await this.db.getAll<LancamentoRow>(
            'SELECT * FROM lancamentos WHERE serie = ? AND parcela > ? AND id != ?',
            [ref.serie, ref.parcela, ref.id],
          )
        : await this.db.getAll<LancamentoRow>(
            'SELECT * FROM lancamentos WHERE serie = ? AND data > ? AND id != ?',
            [ref.serie, formatarDataIso(ref.data), ref.id],
          );
    return rows.map(lancamentoDeRow);
  }

  private async novaSerie(): Promise<number> {
    const r = await this.db.getFirst<{ n: number }>(
      'SELECT COALESCE(MAX(serie), 0) + 1 AS n FROM lancamentos',
    );
    return r?.n ?? 1;
  }

  async temOcorrenciasPosteriores(id: number): Promise<boolean> {
    const l = await this.obterLancamento(id);
    if (!l) return false;
    return (await this.posteriores(l)).length > 0;
  }

  private async inserirLancamento(l: Lancamento): Promise<number> {
    const r = await this.db.run(
      `INSERT INTO lancamentos (
         descricao, valor, data, tipo, conta_id, cartao_id, categoria_id,
         observacao, confirmado, despesa_fixa, parcelas, parcela, serie, fatura
       ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        l.descricao,
        l.valor,
        formatarDataIso(l.data),
        l.tipo,
        l.contaId ?? null,
        l.cartaoId ?? null,
        l.categoriaId ?? null,
        l.observacao ?? null,
        l.confirmado ? 1 : 0,
        l.despesaFixa ? 1 : 0,
        l.parcelas ?? null,
        l.parcela ?? null,
        l.serie ?? null,
        l.fatura ? formatarDataIso(l.fatura) : null,
      ],
    );
    return r.lastInsertRowId;
  }

  private async atualizarLancamento(l: Lancamento): Promise<void> {
    await this.db.run(
      `UPDATE lancamentos SET
         descricao = ?, valor = ?, data = ?, tipo = ?, conta_id = ?, cartao_id = ?,
         categoria_id = ?, observacao = ?, confirmado = ?, despesa_fixa = ?,
         parcelas = ?, parcela = ?, serie = ?, fatura = ?
       WHERE id = ?`,
      [
        l.descricao,
        l.valor,
        formatarDataIso(l.data),
        l.tipo,
        l.contaId ?? null,
        l.cartaoId ?? null,
        l.categoriaId ?? null,
        l.observacao ?? null,
        l.confirmado ? 1 : 0,
        l.despesaFixa ? 1 : 0,
        l.parcelas ?? null,
        l.parcela ?? null,
        l.serie ?? null,
        l.fatura ? formatarDataIso(l.fatura) : null,
        l.id!,
      ],
    );
  }

  private async registrarExclusao(
    l: Lancamento,
    mes: Date,
    proximos: boolean,
  ): Promise<void> {
    if (l.serie == null) return;
    await this.db.run(
      'INSERT INTO recorrencias_excluidas (serie, mes, proximos) VALUES (?, ?, ?)',
      [l.serie, chaveMes(mes), proximos ? 1 : 0],
    );
  }

  private async aplicarNosProximos(antigo: Lancamento, novo: Lancamento): Promise<void> {
    const seguintes = await this.posteriores(antigo);

    if (antigo.despesaFixa && !novo.despesaFixa) {
      for (const o of seguintes) {
        await this.db.run('DELETE FROM lancamentos WHERE id = ?', [o.id!]);
      }
      return;
    }

    const cartoes = await this.cartoesPorId();
    const mudouData = formatarDataIso(novo.data) !== formatarDataIso(antigo.data);
    const deslocamento = indiceMes(novo.data) - indiceMes(antigo.data);
    const mudouOrigem =
      novo.contaId !== antigo.contaId || novo.cartaoId !== antigo.cartaoId;

    for (const o of seguintes) {
      if (novo.descricao !== antigo.descricao) o.descricao = novo.descricao;
      if (novo.valor !== antigo.valor) o.valor = novo.valor;
      if (novo.tipo !== antigo.tipo) o.tipo = novo.tipo;
      if (novo.categoriaId !== antigo.categoriaId) o.categoriaId = novo.categoriaId;
      if (novo.observacao !== antigo.observacao) o.observacao = novo.observacao;
      if (mudouOrigem) {
        o.contaId = novo.contaId;
        o.cartaoId = novo.cartaoId;
      }
      if (mudouData) {
        o.data = dataNoMes(indiceMes(o.data) + deslocamento, novo.data.getDate());
      }
      this.normalizarPagamento(o);
      if (mudouData || mudouOrigem) this.definirFatura(o, cartoes);
      await this.atualizarLancamento(o);
    }

    if (antigo.despesaFixa && deslocamento > 1) {
      for (let k = 1; k < deslocamento; k++) {
        await this.registrarExclusao(
          antigo,
          somarMeses(dataEfetiva(antigo), k),
          false,
        );
      }
    }
  }

  async salvarLancamento(model: Lancamento, proximos = false): Promise<void> {
    await this.db.transaction(async () => {
      if (proximos && model.id != null) {
        const ant = await this.obterLancamento(model.id);
        if (ant) {
          await this.aplicarNosProximos(
            ant,
            this.normalizarPagamento(copiarLancamento(model)),
          );
        }
      }
      const cartoes = await this.cartoesPorId();

      if (model.id != null) {
        const atual = this.normalizarPagamento(copiarLancamento(model));
        if (atual.despesaFixa && atual.serie == null) {
          atual.serie = await this.novaSerie();
        } else if (!atual.despesaFixa && atual.parcela == null) {
          atual.serie = null;
        }
        const anterior = await this.obterLancamento(model.id);
        const mantem =
          anterior != null &&
          anterior.fatura != null &&
          anterior.cartaoId === atual.cartaoId &&
          formatarDataIso(anterior.data) === formatarDataIso(atual.data);
        if (mantem) {
          atual.fatura = anterior.fatura;
        } else {
          this.definirFatura(atual, cartoes);
        }

        if (
          anterior != null &&
          anterior.despesaFixa &&
          (!atual.despesaFixa ||
            chaveMes(dataEfetiva(atual)) !== chaveMes(dataEfetiva(anterior)))
        ) {
          await this.registrarExclusao(
            anterior,
            dataEfetiva(anterior),
            proximos && !atual.despesaFixa,
          );
        }
        await this.atualizarLancamento(atual);
      } else if ((model.parcelas ?? 1) > 1) {
        const total = model.parcelas!;
        if (total < 2 || total > 120) {
          throw new RegraNegocioError('Informe entre 2 e 120 parcelas.');
        }
        const serie = await this.novaSerie();
        for (let n = 1; n <= total; n++) {
          const l = this.normalizarPagamento(copiarLancamento(model));
          l.parcelas = total;
          l.parcela = n;
          l.serie = serie;
          l.valor = this.valorDaParcela(model.valor, n, total);
          l.data = somarMeses(model.data, n - 1);
          l.descricao = model.descricao.trim();
          this.definirFatura(l, cartoes);
          await this.inserirLancamento(l);
        }
      } else if (model.despesaFixa) {
        const serie = await this.novaSerie();
        for (let mes = 0; mes < MESES_RECORRENCIA_FIXA; mes++) {
          const l = this.normalizarPagamento(copiarLancamento(model));
          l.despesaFixa = true;
          l.parcelas = null;
          l.parcela = null;
          l.serie = serie;
          l.data = somarMeses(model.data, mes);
          l.confirmado = mes === 0 && model.confirmado;
          this.definirFatura(l, cartoes);
          await this.inserirLancamento(l);
        }
      } else {
        const l = this.normalizarPagamento(copiarLancamento(model));
        if ((model.parcelas ?? 1) <= 1) l.parcelas = null;
        l.parcela = null;
        l.serie = null;
        this.definirFatura(l, cartoes);
        await this.inserirLancamento(l);
      }
    });
  }

  async garantirRecorrenciasFixasNoMes(ano: number, mes: number): Promise<void> {
    const ini = inicioDoMes(ano, mes);
    const fim = inicioDoMes(ano, mes + 1);

    const rows = await this.db.getAll<LancamentoRow>(
      'SELECT * FROM lancamentos WHERE despesa_fixa = 1',
    );
    if (rows.length === 0) return;

    const alvo = chaveMes(ini);
    const excRows = await this.db.getAll<{ serie: number; mes: string; proximos: number }>(
      'SELECT serie, mes, proximos FROM recorrencias_excluidas',
    );
    const excluidas = new Set(
      excRows
        .filter((e) => e.mes === alvo || (e.proximos === 1 && e.mes <= alvo))
        .map((e) => e.serie),
    );

    const grupos = new Map<number, Lancamento[]>();
    for (const l of rows.map(lancamentoDeRow)) {
      if (l.serie != null) {
        const lista = grupos.get(l.serie) ?? [];
        lista.push(l);
        grupos.set(l.serie, lista);
      }
    }

    await this.db.transaction(async () => {
      for (const [serie, grupo] of grupos.entries()) {
        if (excluidas.has(serie)) continue;
        const temNoMes = grupo.some((l) => {
          const d = dataEfetiva(l);
          return d >= ini && d < fim;
        });
        if (temNoMes) continue;

        grupo.sort((a, b) => dataEfetiva(a).getTime() - dataEfetiva(b).getTime());
        const inicio = grupo[0];
        const modelo = grupo[grupo.length - 1];
        const base = dataEfetiva(inicio);
        const meses =
          (ini.getFullYear() - base.getFullYear()) * 12 +
          (ini.getMonth() - base.getMonth());
        if (meses < 0) continue;

        await this.inserirLancamento({
          descricao: modelo.descricao,
          valor: modelo.valor,
          data: somarMeses(inicio.data, meses),
          fatura: inicio.fatura ? somarMeses(inicio.fatura, meses) : null,
          tipo: modelo.tipo,
          contaId: modelo.contaId,
          cartaoId: modelo.cartaoId,
          categoriaId: modelo.categoriaId,
          observacao: modelo.observacao,
          confirmado: false,
          despesaFixa: true,
          serie,
        });
      }
    });
  }

  async pagarFaturaDoMes(cartaoId: number, ano: number, mes: number): Promise<number[]> {
    const ini = inicioDoMes(ano, mes);
    const fim = inicioDoMes(ano, mes + 1);
    return this.db.transaction(async () => {
      const pendentes = await this.db.getAll<{ id: number }>(
        `SELECT id FROM lancamentos
         WHERE cartao_id = ? AND confirmado = 0
           AND COALESCE(fatura, data) >= ? AND COALESCE(fatura, data) < ?`,
        [cartaoId, formatarDataIso(ini), formatarDataIso(fim)],
      );
      const ids = pendentes.map((r) => r.id);
      for (const id of ids) {
        await this.db.run('UPDATE lancamentos SET confirmado = 1 WHERE id = ?', [id]);
      }
      return ids;
    });
  }

  async marcarPendentes(ids: number[]): Promise<void> {
    await this.db.transaction(async () => {
      for (const id of ids) {
        await this.db.run('UPDATE lancamentos SET confirmado = 0 WHERE id = ?', [id]);
      }
    });
  }

  async excluirLancamento(id: number, proximos = false): Promise<void> {
    await this.db.transaction(async () => {
      const l = await this.obterLancamento(id);
      if (!l) return;
      if (proximos) {
        for (const o of await this.posteriores(l)) {
          await this.db.run('DELETE FROM lancamentos WHERE id = ?', [o.id!]);
        }
      }
      if (l.despesaFixa) {
        await this.registrarExclusao(l, dataEfetiva(l), proximos);
      }
      await this.db.run('DELETE FROM lancamentos WHERE id = ?', [id]);
    });
  }

  async alternarPagamento(id: number): Promise<void> {
    await this.db.run(
      'UPDATE lancamentos SET confirmado = 1 - confirmado WHERE id = ?',
      [id],
    );
  }
}
