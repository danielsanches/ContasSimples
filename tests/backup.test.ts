import { describe, expect, it } from 'vitest';

import {
  ArquivoBackup,
  BackupAutomatico,
  DestinoBackup,
} from '../src/model/backupAutomatico';
import { RegraNegocioError } from '../src/model/repositorio';
import { criarServicos } from '../src/model/servicos';
import { TipoLancamento, criarDataLocal, formatarDataIso } from '../src/model/types';
import { NodeSqliteAdapter } from './nodeDb';

class DestinoMemoria implements DestinoBackup {
  arquivos = new Map<string, string>();
  falhar = false;

  async gravar(_pasta: string, nome: string, conteudo: string): Promise<void> {
    if (this.falhar) throw new Error('disco cheio');
    this.arquivos.set(nome, conteudo);
  }

  async listar(): Promise<ArquivoBackup[]> {
    return [...this.arquivos.keys()].map((nome) => ({ nome, uri: nome }));
  }

  async apagar(uri: string): Promise<void> {
    this.arquivos.delete(uri);
  }
}

describe('Backup JSON v1 e Backup Automático', () => {
  it('exporta e restaura preservando fatura, séries e recorrências excluídas', async () => {
    const db1 = new NodeSqliteAdapter();
    const s1 = await criarServicos(db1, 'Daniel');

    await s1.repo.salvarCartao({
      nome: 'Ourocard',
      cor: '#f97316',
      arquivado: false,
      diaFechamento: 30,
      diaVencimento: 10,
    });
    const cartao = (await s1.repo.listarCartoes())[0];

    await s1.repo.salvarLancamento({
      descricao: 'TV',
      valor: 200000,
      data: criarDataLocal(2026, 10, 15),
      tipo: TipoLancamento.Despesa,
      cartaoId: cartao.id,
      confirmado: false,
      despesaFixa: false,
      parcelas: 2,
    });

    const json = await s1.backup.exportar();
    const parsed = JSON.parse(json);
    expect(parsed.versao).toBe(1);
    expect(parsed.lancamentos).toHaveLength(2);
    expect(parsed.lancamentos[0].descricao).toBe('TV (1/2)');
    expect(parsed.lancamentos[0].fatura).toBe('2026-11-10');

    const db2 = new NodeSqliteAdapter();
    const s2 = await criarServicos(db2, 'Outro');
    await s2.backup.restaurar(json);

    const usuario = await s2.repo.obterUsuario();
    expect(usuario.nomeExibicao).toBe('Daniel');
    const nov = await s2.repo.listarLancamentos(2026, 11);
    expect(nov.itens).toHaveLength(1);
    expect(nov.itens[0].lancamento.descricao).toBe('TV');
    expect(nov.itens[0].lancamento.parcela).toBe(1);
    expect(formatarDataIso(nov.itens[0].lancamento.fatura!)).toBe('2026-11-10');

    db1.fechar();
    db2.fechar();
  });

  it('rejeita JSON inválido ou versão desconhecida e ignora Transferencia', async () => {
    const db = new NodeSqliteAdapter();
    const s = await criarServicos(db, 'Daniel');

    await expect(s.backup.restaurar('{invalido')).rejects.toThrow(RegraNegocioError);
    await expect(s.backup.restaurar(JSON.stringify({ versao: 99 }))).rejects.toThrow(
      RegraNegocioError,
    );

    const legado = JSON.stringify({
      versao: 1,
      contas: [{ nome: 'Principal', saldoInicial: 0, arquivada: false }],
      cartoes: [],
      categorias: [],
      lancamentos: [
        {
          descricao: 'Transf antiga',
          valor: 50,
          data: '2026-10-01T00:00:00',
          tipo: 'Transferencia',
          contaNome: 'Principal',
        },
        {
          descricao: 'Notebook (1/2)',
          valor: 100,
          data: '2026-10-05T00:00:00',
          tipo: 'Despesa',
          contaNome: 'Principal',
          parcelas: 2,
        },
        {
          descricao: 'Notebook (2/2)',
          valor: 100,
          data: '2026-11-05T00:00:00',
          tipo: 'Despesa',
          contaNome: 'Principal',
          parcelas: 2,
        },
      ],
    });
    await s.backup.restaurar(legado);

    const out = await s.repo.listarLancamentos(2026, 10);
    const nov = await s.repo.listarLancamentos(2026, 11);
    expect(out.itens).toHaveLength(1);
    expect(out.itens[0].lancamento.descricao).toBe('Notebook');
    expect(out.itens[0].lancamento.parcela).toBe(1);
    expect(out.itens[0].lancamento.serie).toBe(nov.itens[0].lancamento.serie);

    db.fechar();
  });

  it('BackupAutomatico grava quando vencido e mantém no máximo 8 arquivos', async () => {
    const db = new NodeSqliteAdapter();
    const s = await criarServicos(db, 'Daniel');
    const destino = new DestinoMemoria();
    const auto = new BackupAutomatico(s.repo, s.backup, destino);

    expect((await auto.estado()).ativo).toBe(false);
    expect(await auto.executarSeVencido()).toBe(false);

    await auto.definirPasta('content://pasta', 'Drive');
    const dia1 = criarDataLocal(2026, 10, 1);
    expect(await auto.executarSeVencido(dia1)).toBe(true);
    // 3 dias depois: ainda não venceu (< 6 dias)
    expect(await auto.executarSeVencido(criarDataLocal(2026, 10, 4))).toBe(false);
    // 7 dias depois: venceu
    expect(await auto.executarSeVencido(criarDataLocal(2026, 10, 8))).toBe(true);

    // Simula 10 backups + 1 arquivo estranho -> mantém 8 backups + o estranho
    destino.arquivos.set('outro-arquivo.txt', 'nao apagar');
    for (let d = 10; d <= 19; d++) {
      await auto.executar(criarDataLocal(2026, 10, d));
    }
    expect(destino.arquivos.has('outro-arquivo.txt')).toBe(true);
    const backups = [...destino.arquivos.keys()].filter((k) =>
      k.startsWith('contas-simples-'),
    );
    expect(backups).toHaveLength(BackupAutomatico.MANTER);

    db.fechar();
  });
});
