export type SqlParam = string | number | null;

export interface RunResult {
  lastInsertRowId: number;
  changes: number;
}

/**
 * Interface mínima de acesso ao SQLite.
 * Em produção usa `expo-sqlite`; nos testes unitários usa `node:sqlite` em memória.
 */
export interface SqliteDb {
  exec(sql: string): Promise<void>;
  run(sql: string, params?: SqlParam[]): Promise<RunResult>;
  getAll<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  getFirst<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | null>;
  transaction<T>(fn: () => Promise<T>): Promise<T>;
}
