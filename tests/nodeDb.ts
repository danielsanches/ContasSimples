import { DatabaseSync } from 'node:sqlite';

import { RunResult, SqlParam, SqliteDb } from '../src/model/db';

/**
 * Adaptador SQLite em memória usando `node:sqlite` (nativo do Node 24) para
 * executar testes reais contra SQLite sem compilar módulos nativos.
 */
export class NodeSqliteAdapter implements SqliteDb {
  private readonly db: DatabaseSync;
  private emTransacao = false;

  constructor(caminho = ':memory:') {
    this.db = new DatabaseSync(caminho);
  }

  async exec(sql: string): Promise<void> {
    this.db.exec(sql);
  }

  async run(sql: string, params: SqlParam[] = []): Promise<RunResult> {
    const stmt = this.db.prepare(sql);
    const r = stmt.run(...params);
    return {
      lastInsertRowId: Number(r.lastInsertRowid),
      changes: Number(r.changes),
    };
  }

  async getAll<T = Record<string, unknown>>(
    sql: string,
    params: SqlParam[] = [],
  ): Promise<T[]> {
    const stmt = this.db.prepare(sql);
    return stmt.all(...params) as T[];
  }

  async getFirst<T = Record<string, unknown>>(
    sql: string,
    params: SqlParam[] = [],
  ): Promise<T | null> {
    const stmt = this.db.prepare(sql);
    const row = stmt.get(...params);
    return (row as T | undefined) ?? null;
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    if (this.emTransacao) return fn();
    this.emTransacao = true;
    this.db.exec('BEGIN');
    try {
      const resultado = await fn();
      this.db.exec('COMMIT');
      return resultado;
    } catch (e) {
      this.db.exec('ROLLBACK');
      throw e;
    } finally {
      this.emTransacao = false;
    }
  }

  fechar(): void {
    this.db.close();
  }
}
