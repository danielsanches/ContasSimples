import { describe, expect, it } from 'vitest';

import { SegurancaServico } from '../src/model/seguranca';
import { criarServicos } from '../src/model/servicos';
import { NodeSqliteAdapter } from './nodeDb';

describe('SegurancaServico (biometria e carência de 15s)', () => {
  it('inicia desligado, exige biometria para ativar/desativar e respeita carência de 15s', async () => {
    const db = new NodeSqliteAdapter();
    const s = await criarServicos(db, 'Daniel');

    let relogio = 1_000_000;
    let aprovar = true;
    const seg = new SegurancaServico(
      s.repo,
      async () => aprovar,
      async () => true,
      true,
      15_000,
      () => relogio,
    );

    await seg.carregar();
    expect(seg.estado.ativo).toBe(false);
    expect(seg.estado.bloqueado).toBe(false);

    // Ativa com sucesso
    expect(await seg.ativar()).toBeNull();
    expect(seg.estado.ativo).toBe(true);
    expect(seg.estado.bloqueado).toBe(false);

    // Segundo plano por 10s (< 15s): não bloqueia
    seg.aoIrParaSegundoPlano();
    relogio += 10_000;
    seg.aoVoltar();
    expect(seg.estado.bloqueado).toBe(false);

    // Segundo plano por 15s: bloqueia
    seg.aoIrParaSegundoPlano();
    relogio += 15_000;
    seg.aoVoltar();
    expect(seg.estado.bloqueado).toBe(true);

    // Falha ao desbloquear mantém bloqueado
    aprovar = false;
    expect(await seg.desbloquear()).toBe(false);
    expect(seg.estado.bloqueado).toBe(true);

    // Sucesso ao desbloquear libera
    aprovar = true;
    expect(await seg.desbloquear()).toBe(true);
    expect(seg.estado.bloqueado).toBe(false);

    // Desativar exige biometria
    aprovar = false;
    expect(await seg.desativar()).toBe('Autenticação não confirmada.');
    expect(seg.estado.ativo).toBe(true);

    aprovar = true;
    expect(await seg.desativar()).toBeNull();
    expect(seg.estado.ativo).toBe(false);

    db.fechar();
  });

  it('reabre bloqueado quando a preferência biometria=1 está salva', async () => {
    const db = new NodeSqliteAdapter();
    const s = await criarServicos(db, 'Daniel');
    await s.repo.salvarPreferencia(SegurancaServico.CHAVE, '1');

    const seg = new SegurancaServico(
      s.repo,
      async () => true,
      async () => true,
      true,
    );
    await seg.carregar();
    expect(seg.estado.ativo).toBe(true);
    expect(seg.estado.bloqueado).toBe(true);

    db.fechar();
  });
});
