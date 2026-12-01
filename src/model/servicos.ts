import { BackupServico } from './backup';
import { BackupAutomatico } from './backupAutomatico';
import { inicializarBanco } from './banco';
import { SqliteDb } from './db';
import { RelatorioServico } from './relatorio';
import { Repositorio } from './repositorio';
import { SegurancaServico } from './seguranca';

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
  readonly seguranca?: SegurancaServico;
  readonly automatico?: BackupAutomatico;
}

export async function criarServicos(
  db: SqliteDb,
  nomePadrao = 'Usuário',
  extras: {
    seguranca?: (repo: Repositorio) => SegurancaServico;
    automatico?: (repo: Repositorio, backup: BackupServico) => BackupAutomatico;
  } = {},
): Promise<ServicosApp> {
  await inicializarBanco(db, nomePadrao);
  const repo = new Repositorio(db);
  const relatorio = new RelatorioServico(db);
  const backup = new BackupServico(db);
  const seguranca = extras.seguranca?.(repo);
  if (seguranca) await seguranca.carregar();
  const automatico = extras.automatico?.(repo, backup);

  return {
    db,
    repo,
    relatorio,
    backup,
    mudancas: new NotificadorMudancas(),
    seguranca,
    automatico,
  };
}
