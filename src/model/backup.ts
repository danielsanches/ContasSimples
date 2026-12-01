import { atribuirSeries } from './banco';
import { SqliteDb } from './db';
import {
  RegraNegocioError,
  Repositorio,
  cartaoDeRow,
  categoriaDeRow,
  contaDeRow,
  lancamentoDeRow,
} from './repositorio';
import {
  descricaoExibicao,
  formatarDataIso,
  nomeTipoCategoria,
  nomeTipoLancamento,
  parseDataIso,
  separarParcela,
  tipoCategoriaDeNomeBackup,
  tipoLancamentoDeNomeBackup,
} from './types';

function paraDecimal(centavos: number): number {
  return centavos / 100;
}

function paraCentavos(valor: number): number {
  return Math.round(valor * 100);
}

/**
 * Backup e restauração em JSON versão 1 — mesmo contrato do app Flutter e do sistema web.
 */
export class BackupServico {
  constructor(public readonly db: SqliteDb) {}

  async exportar(): Promise<string> {
    const repo = new Repositorio(this.db);
    const usuario = await repo.obterUsuario();
    const contas = (await this.db.getAll<any>('SELECT * FROM contas')).map(contaDeRow);
    const cartoes = (await this.db.getAll<any>('SELECT * FROM cartoes')).map(cartaoDeRow);
    const categorias = (await this.db.getAll<any>('SELECT * FROM categorias')).map(
      categoriaDeRow,
    );
    const lancamentos = (
      await this.db.getAll<any>('SELECT * FROM lancamentos ORDER BY id')
    ).map(lancamentoDeRow);
    const excluidas = await this.db.getAll<{
      serie: number;
      mes: string;
      proximos: number;
    }>('SELECT serie, mes, proximos FROM recorrencias_excluidas');

    const nomePorId = <T extends { id?: number; nome: string }>(
      itens: T[],
      id?: number | null,
    ): string | null => {
      if (id == null) return null;
      return itens.find((i) => i.id === id)?.nome ?? null;
    };

    const mapa = {
      versao: 1,
      exportadoEm: new Date().toISOString(),
      usuario: {
        nomeUsuario: 'usuario',
        nomeExibicao: usuario.nomeExibicao,
        email: usuario.email,
      },
      contas: contas.map((c) => ({
        nome: c.nome,
        saldoInicial: paraDecimal(c.saldoInicial),
        arquivada: c.arquivada,
      })),
      cartoes: cartoes.map((c) => ({
        nome: c.nome,
        corIcone: c.cor,
        arquivado: c.arquivado,
        diaFechamento: c.diaFechamento ?? null,
        diaVencimento: c.diaVencimento ?? null,
      })),
      categorias: categorias.map((c) => ({
        nome: c.nome,
        tipo: nomeTipoCategoria(c.tipo),
        icone: c.icone,
        corIcone: c.cor,
        categoriaPaiNome: nomePorId(categorias, c.paiId),
        arquivada: c.arquivada,
        ehPadrao: c.ehPadrao,
      })),
      lancamentos: lancamentos.map((l) => ({
        descricao: descricaoExibicao(l),
        valor: paraDecimal(l.valor),
        data: `${formatarDataIso(l.data)}T00:00:00`,
        tipo: nomeTipoLancamento(l.tipo),
        contaNome: nomePorId(contas, l.contaId),
        cartaoNome: nomePorId(cartoes, l.cartaoId),
        categoriaNome: nomePorId(categorias, l.categoriaId),
        observacao: l.observacao ?? null,
        confirmado: l.confirmado,
        despesaFixa: l.despesaFixa,
        parcelas: l.parcelas ?? null,
        fatura: l.fatura ? formatarDataIso(l.fatura) : null,
        serie: l.serie ?? null,
      })),
      recorrenciasExcluidas: excluidas.map((e) => ({
        serie: e.serie,
        mes: e.mes,
        proximos: e.proximos === 1,
      })),
    };

    return JSON.stringify(mapa, null, 2);
  }

  async restaurar(json: string): Promise<void> {
    let dados: any;
    try {
      dados = JSON.parse(json);
    } catch {
      throw new RegraNegocioError('Arquivo de backup inválido.');
    }
    if (!dados || typeof dados !== 'object' || dados.versao !== 1) {
      throw new RegraNegocioError('Versão de backup não suportada.');
    }

    await this.db.transaction(async () => {
      await this.db.run('DELETE FROM lancamentos');
      await this.db.run('DELETE FROM recorrencias_excluidas');
      await this.db.run('DELETE FROM categorias');
      await this.db.run('DELETE FROM cartoes');
      await this.db.run('DELETE FROM contas');

      if (dados.usuario) {
        await this.db.run(
          'UPDATE usuario SET nome_exibicao = ?, email = ? WHERE id = 1',
          [dados.usuario.nomeExibicao ?? 'Usuário', dados.usuario.email ?? ''],
        );
      }

      const contas = new Map<string, number>();
      for (const c of dados.contas ?? []) {
        const r = await this.db.run(
          'INSERT INTO contas (nome, saldo_inicial, arquivada) VALUES (?, ?, ?)',
          [c.nome, paraCentavos(c.saldoInicial ?? 0), c.arquivada === true ? 1 : 0],
        );
        contas.set(c.nome, r.lastInsertRowId);
      }

      const cartoes = new Map<string, number>();
      for (const c of dados.cartoes ?? []) {
        const r = await this.db.run(
          `INSERT INTO cartoes (nome, cor, arquivado, dia_fechamento, dia_vencimento)
           VALUES (?, ?, ?, ?, ?)`,
          [
            c.nome,
            c.corIcone ?? '#f97316',
            c.arquivado === true ? 1 : 0,
            c.diaFechamento ?? null,
            c.diaVencimento ?? null,
          ],
        );
        cartoes.set(c.nome, r.lastInsertRowId);
      }

      const categorias = new Map<string, number>();
      const listaCats: any[] = dados.categorias ?? [];
      for (const c of listaCats.filter((x) => x.categoriaPaiNome == null)) {
        const r = await this.db.run(
          `INSERT INTO categorias (nome, tipo, icone, cor, pai_id, arquivada, eh_padrao)
           VALUES (?, ?, ?, ?, NULL, ?, ?)`,
          [
            c.nome,
            tipoCategoriaDeNomeBackup(c.tipo),
            c.icone ?? 'bi-tag',
            c.corIcone ?? '#6366f1',
            c.arquivada === true ? 1 : 0,
            c.ehPadrao === true ? 1 : 0,
          ],
        );
        categorias.set(c.nome, r.lastInsertRowId);
      }
      for (const c of listaCats.filter((x) => x.categoriaPaiNome != null)) {
        const paiId = categorias.get(c.categoriaPaiNome) ?? null;
        const r = await this.db.run(
          `INSERT INTO categorias (nome, tipo, icone, cor, pai_id, arquivada, eh_padrao)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            c.nome,
            tipoCategoriaDeNomeBackup(c.tipo),
            c.icone ?? 'bi-tag',
            c.corIcone ?? '#6366f1',
            paiId,
            c.arquivada === true ? 1 : 0,
            c.ehPadrao === true ? 1 : 0,
          ],
        );
        categorias.set(c.nome, r.lastInsertRowId);
      }

      const achar = (mapa: Map<string, number>, nome: unknown): number | null =>
        typeof nome === 'string' ? (mapa.get(nome) ?? null) : null;

      for (const l of dados.lancamentos ?? []) {
        if (l.tipo === 'Transferencia') continue;
        const data = parseDataIso(l.data);
        const serie: number | null = l.serie ?? null;
        const sep =
          serie == null
            ? { descricao: String(l.descricao), parcela: null }
            : separarParcela(String(l.descricao), l.parcelas ?? null);
        await this.db.run(
          `INSERT INTO lancamentos (
             descricao, valor, data, tipo, conta_id, cartao_id, categoria_id,
             observacao, confirmado, despesa_fixa, parcelas, parcela, serie, fatura
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            sep.descricao,
            paraCentavos(l.valor),
            formatarDataIso(data),
            tipoLancamentoDeNomeBackup(l.tipo),
            achar(contas, l.contaNome),
            achar(cartoes, l.cartaoNome),
            achar(categorias, l.categoriaNome),
            l.observacao ?? null,
            l.confirmado !== false ? 1 : 0,
            l.despesaFixa === true ? 1 : 0,
            l.parcelas ?? null,
            sep.parcela,
            serie,
            l.fatura ? formatarDataIso(parseDataIso(l.fatura)) : null,
          ],
        );
      }

      for (const e of dados.recorrenciasExcluidas ?? []) {
        await this.db.run(
          'INSERT INTO recorrencias_excluidas (serie, mes, proximos) VALUES (?, ?, ?)',
          [e.serie, e.mes, e.proximos === true ? 1 : 0],
        );
      }

      await atribuirSeries(this.db);
    });
  }
}
