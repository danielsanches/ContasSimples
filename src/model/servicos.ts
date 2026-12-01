import { BackupServico } from './backup';
import { inicializarBanco } from './banco';
import { SqliteDb } from './db';
import { RelatorioServico } from './relatorio';
import { Repositorio } from './repositorio';

type Ouvinte = () => void;

export class NotificadorMudancas {
  private versao = 0;
  private readonly ouvintes = new Set<Ouvinte>();

  get atual(): number {
    return this.versao;
  }

  notificar(): void {
    this.versao += 1;
    for (const fn of this.ouvintes) fn();
  }

  assinar(fn: Ouvinte): () => void {
    this.ouvintes.add(fn);
    return () => {
      this.ouvintes.delete(fn);
    };
  }
}

export interface ServicosApp {
  readonly db: SqliteDb;
  readonly repo: Repositorio;
  readonly relatorio: RelatorioServico;
  readonly backup: BackupServico;
  readonly mudancas: NotificadorMudancas;
}

export async function criarServicos(
  db: SqliteDb,
  nomePadrao = 'Usuário',
): Promise<ServicosApp> {
  await inicializarBanco(db, nomePadrao);
  return {
    db,
    repo: new Repositorio(db),
    relatorio: new RelatorioServico(db),
    backup: new BackupServico(db),
    mudancas: new NotificadorMudancas(),
  };
}
