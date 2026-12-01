import { BackupServico } from './backup';
import { Repositorio } from './repositorio';

export interface ArquivoBackup {
  nome: string;
  uri: string;
}

export interface DestinoBackup {
  gravar(pasta: string, nome: string, conteudo: string): Promise<void>;
  listar(pasta: string): Promise<ArquivoBackup[]>;
  apagar(uri: string): Promise<void>;
}

export interface EstadoBackupAuto {
  ativo: boolean;
  pasta: string | null;
  nomePasta: string | null;
  ultimo: Date | null;
  erro: string | null;
  atrasado: boolean;
}

const MS_DIA = 86_400_000;

export class BackupAutomatico {
  static readonly VENCE_MS = 6 * MS_DIA;
  static readonly LIMITE_ATRASO_MS = 9 * MS_DIA;
  static readonly MANTER = 8;
  private static readonly PREFIXO = 'contas-simples-';

  private static readonly K_PASTA = 'backup_auto_pasta';
  private static readonly K_NOME = 'backup_auto_nome';
  private static readonly K_ULTIMO = 'backup_auto_ultimo';
  private static readonly K_ERRO = 'backup_auto_erro';

  constructor(
    private readonly repo: Repositorio,
    private readonly backup: BackupServico,
    private readonly destino: DestinoBackup,
  ) {}

  static nomeDoArquivo(d: Date): string {
    const dois = (v: number) => String(v).padStart(2, '0');
    return `${BackupAutomatico.PREFIXO}${d.getFullYear()}-${dois(d.getMonth() + 1)}-${dois(d.getDate())}.json`;
  }

  async estado(agora: Date = new Date()): Promise<EstadoBackupAuto> {
    const pasta = await this.repo.obterPreferencia(BackupAutomatico.K_PASTA);
    const nomePasta = await this.repo.obterPreferencia(BackupAutomatico.K_NOME);
    const ultimoStr = await this.repo.obterPreferencia(BackupAutomatico.K_ULTIMO);
    const erroStr = await this.repo.obterPreferencia(BackupAutomatico.K_ERRO);

    const ativo = Boolean(pasta && pasta.length > 0);
    const ultimo = ultimoStr && ultimoStr.length > 0 ? new Date(ultimoStr) : null;
    const erro = erroStr && erroStr.length > 0 ? erroStr : null;
    const atrasado =
      ativo &&
      (ultimo == null ||
        agora.getTime() - ultimo.getTime() > BackupAutomatico.LIMITE_ATRASO_MS);

    return {
      ativo,
      pasta: ativo ? pasta : null,
      nomePasta: nomePasta && nomePasta.length > 0 ? nomePasta : null,
      ultimo,
      erro,
      atrasado,
    };
  }

  async definirPasta(uri: string, nome: string): Promise<void> {
    await this.repo.salvarPreferencia(BackupAutomatico.K_PASTA, uri);
    await this.repo.salvarPreferencia(BackupAutomatico.K_NOME, nome);
    await this.repo.salvarPreferencia(BackupAutomatico.K_ERRO, '');
  }

  async desativar(): Promise<void> {
    await this.repo.salvarPreferencia(BackupAutomatico.K_PASTA, '');
    await this.repo.salvarPreferencia(BackupAutomatico.K_NOME, '');
    await this.repo.salvarPreferencia(BackupAutomatico.K_ERRO, '');
  }

  async executar(agora: Date = new Date()): Promise<void> {
    const atual = await this.estado(agora);
    if (!atual.ativo || !atual.pasta) return;
    try {
      const json = await this.backup.exportar();
      await this.destino.gravar(
        atual.pasta,
        BackupAutomatico.nomeDoArquivo(agora),
        json,
      );
      await this.repo.salvarPreferencia(BackupAutomatico.K_ULTIMO, agora.toISOString());
      await this.repo.salvarPreferencia(BackupAutomatico.K_ERRO, '');
    } catch (e) {
      await this.repo.salvarPreferencia(BackupAutomatico.K_ERRO, String(e));
      throw e;
    }

    try {
      const nossos = (await this.destino.listar(atual.pasta))
        .filter(
          (a) =>
            a.nome.startsWith(BackupAutomatico.PREFIXO) && a.nome.endsWith('.json'),
        )
        .sort((a, b) => b.nome.localeCompare(a.nome));
      for (const velho of nossos.slice(BackupAutomatico.MANTER)) {
        await this.destino.apagar(velho.uri);
      }
    } catch {
      // Limpar antigos é best-effort: o backup atual já foi gravado.
    }
  }

  async executarSeVencido(agora: Date = new Date()): Promise<boolean> {
    const e = await this.estado(agora);
    if (!e.ativo) return false;
    if (e.ultimo != null && agora.getTime() - e.ultimo.getTime() < BackupAutomatico.VENCE_MS) {
      return false;
    }
    await this.executar(agora);
    return true;
  }
}
