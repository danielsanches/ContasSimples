import { Repositorio } from './repositorio';

export type AutenticadorFn = (motivo: string) => Promise<boolean>;
export type VerificaSuporteFn = () => Promise<boolean>;

export interface EstadoSeguranca {
  ativo: boolean;
  bloqueado: boolean;
  plataformaSuportada: boolean;
}

type Ouvinte = (estado: EstadoSeguranca) => void;

/**
 * Bloqueio do app por biometria (ou PIN/padrão do aparelho).
 * Protege apenas a tela: banco SQLite e JSON de backup continuam sem criptografia.
 */
export class SegurancaServico {
  static readonly CHAVE = 'biometria';

  private _ativo = false;
  private _bloqueado = false;
  private _autenticando = false;
  private _pausadoEm: number | null = null;
  private readonly ouvintes = new Set<Ouvinte>();

  constructor(
    private readonly repo: Repositorio,
    private readonly autenticador: AutenticadorFn,
    private readonly suportado: VerificaSuporteFn,
    public readonly plataformaSuportada: boolean,
    public readonly tempoDeCarenciaMs = 15_000,
    private readonly agoraMs: () => number = () => Date.now(),
  ) {}

  get estado(): EstadoSeguranca {
    return {
      ativo: this._ativo,
      bloqueado: this._bloqueado,
      plataformaSuportada: this.plataformaSuportada,
    };
  }

  assinar(fn: Ouvinte): () => void {
    this.ouvintes.add(fn);
    return () => {
      this.ouvintes.delete(fn);
    };
  }

  private notificar(): void {
    const snap = this.estado;
    for (const fn of this.ouvintes) fn(snap);
  }

  async carregar(): Promise<void> {
    const salvo = await this.repo.obterPreferencia(SegurancaServico.CHAVE);
    this._ativo = this.plataformaSuportada && salvo === '1';
    this._bloqueado = this._ativo;
    this.notificar();
  }

  private async autenticar(motivo: string): Promise<boolean> {
    this._autenticando = true;
    try {
      return await this.autenticador(motivo);
    } catch {
      return false;
    } finally {
      this._autenticando = false;
    }
  }

  async ativar(): Promise<string | null> {
    if (!this.plataformaSuportada) return 'Indisponível nesta plataforma.';
    if (!(await this.suportado())) {
      return 'Este aparelho não tem biometria nem bloqueio de tela configurado.';
    }
    if (!(await this.autenticar('Confirme sua identidade para ativar o bloqueio'))) {
      return 'Autenticação não confirmada.';
    }
    await this.repo.salvarPreferencia(SegurancaServico.CHAVE, '1');
    this._ativo = true;
    this._bloqueado = false;
    this.notificar();
    return null;
  }

  async desativar(): Promise<string | null> {
    if (!(await this.autenticar('Confirme sua identidade para desativar o bloqueio'))) {
      return 'Autenticação não confirmada.';
    }
    await this.repo.salvarPreferencia(SegurancaServico.CHAVE, '0');
    this._ativo = false;
    this._bloqueado = false;
    this.notificar();
    return null;
  }

  async desbloquear(): Promise<boolean> {
    if (!this._bloqueado) return true;
    if (!(await this.autenticar('Desbloqueie para abrir o Contas Simples'))) {
      return false;
    }
    this._bloqueado = false;
    this.notificar();
    return true;
  }

  aoIrParaSegundoPlano(): void {
    if (this._autenticando) return;
    this._pausadoEm = this.agoraMs();
  }

  aoVoltar(): void {
    const saiu = this._pausadoEm;
    this._pausadoEm = null;
    if (!this._ativo || this._autenticando || saiu == null) return;
    if (this.agoraMs() - saiu >= this.tempoDeCarenciaMs) {
      this._bloqueado = true;
      this.notificar();
    }
  }
}
