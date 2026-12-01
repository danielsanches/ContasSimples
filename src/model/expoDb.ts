import * as SQLite from 'expo-sqlite';

import { RunResult, SqlParam, SqliteDb } from './db';

export class ExpoSqliteAdapter implements SqliteDb {
  constructor(private readonly db: SQLite.SQLiteDatabase) {}

  static async abrir(nome = 'contas.db'): Promise<ExpoSqliteAdapter> {
    const db = await SQLite.openDatabaseAsync(nome);
    return new ExpoSqliteAdapter(db);
  }

  async exec(sql: string): Promise<void> {
    await this.db.execAsync(sql);
  }

  async run(sql: string, params: SqlParam[] = []): Promise<RunResult> {
    const r = await this.db.runAsync(sql, params);
    return { lastInsertRowId: r.lastInsertRowId, changes: r.changes };
  }

  async getAll<T = Record<string, unknown>>(
    sql: string,
    params: SqlParam[] = [],
  ): Promise<T[]> {
    return this.db.getAllAsync<T>(sql, params);
  }

  async getFirst<T = Record<string, unknown>>(
    sql: string,
    params: SqlParam[] = [],
  ): Promise<T | null> {
    return this.db.getFirstAsync<T>(sql, params);
  }

  async transaction<T>(fn: () => Promise<T>): Promise<T> {
    let resultado!: T;
    await this.db.withTransactionAsync(async () => {
      resultado = await fn();
    });
    return resultado;
  }
}
