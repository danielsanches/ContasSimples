import { describe, expect, it } from 'vitest';

import { RegraNegocioError } from '../src/model/repositorio';
import { criarServicos } from '../src/model/servicos';
import {
  TipoCategoria,
  TipoLancamento,
  criarDataLocal,
  descricaoExibicao,
  faturaDe,
  fechamentoDaFatura,
  formatarDataIso,
} from '../src/model/types';
import { NodeSqliteAdapter } from './nodeDb';

async function criarAmbiente() {
  const db = new NodeSqliteAdapter();
  const servicos = await criarServicos(db, 'Daniel');
  return { ...servicos, db };
}

describe('Regras de negócio — Contas Simples', () => {
  it('calcula vencimento e fechamento da fatura corretamente', () => {
    const ourocard = {
      nome: 'Ourocard',
      cor: '#f97316',
      arquivado: false,
      diaFechamento: 30,
      diaVencimento: 10,
    };

    // Antes do fechamento (15/10) -> fecha 30/10, vence 10/11
    const v1 = faturaDe(ourocard, criarDataLocal(2026, 10, 15));
    expect(formatarDataIso(v1!)).toBe('2026-11-10');
    expect(formatarDataIso(fechamentoDaFatura(ourocard, v1!))).toBe('2026-10-30');

    // Após fechamento (31/10) -> fecha 30/11, vence 10/12
    const v2 = faturaDe(ourocard, criarDataLocal(2026, 10, 31));
    expect(formatarDataIso(v2!)).toBe('2026-12-10');

    // Cartão com vencimento no mesmo mês (fecha 5, vence 20)
    const mesmoMes = {
      nome: 'Inter',
      cor: '#f97316',
      arquivado: false,
      diaFechamento: 5,
      diaVencimento: 20,
    };
    expect(formatarDataIso(faturaDe(mesmoMes, criarDataLocal(2026, 10, 4))!)).toBe(
      '2026-10-20',
    );
    expect(formatarDataIso(faturaDe(mesmoMes, criarDataLocal(2026, 10, 6))!)).toBe(
      '2026-11-20',
    );
  });

  it('divide parcelas absorvendo arredondamento na última e grava serie/parcela', async () => {
    const { db, repo } = await criarAmbiente();
    const conta = (await repo.listarContas())[0];

    await repo.salvarLancamento({
      descricao: 'Notebook',
      valor: 10000, // R$ 100,00 em 3x -> 33,33 + 33,33 + 33,34
      data: criarDataLocal(2026, 1, 10),
      tipo: TipoLancamento.Despesa,
      contaId: conta.id,
      confirmado: false,
      despesaFixa: false,
      parcelas: 3,
    });

    const m1 = await repo.listarLancamentos(2026, 1);
    const m2 = await repo.listarLancamentos(2026, 2);
    const m3 = await repo.listarLancamentos(2026, 3);

    expect(m1.itens[0].lancamento.valor).toBe(3333);
    expect(m2.itens[0].lancamento.valor).toBe(3333);
    expect(m3.itens[0].lancamento.valor).toBe(3334);
    expect(descricaoExibicao(m2.itens[0].lancamento)).toBe('Notebook (2/3)');
    expect(m1.itens[0].lancamento.serie).toBe(m3.itens[0].lancamento.serie);

    db.fechar();
  });

  it('receita fixa gera 24 meses para frente e não gera antes do início', async () => {
    const { db, repo } = await criarAmbiente();
    const conta = (await repo.listarContas())[0];

    await repo.salvarLancamento({
      descricao: 'Salário',
      valor: 500000,
      data: criarDataLocal(2026, 5, 5),
      tipo: TipoLancamento.Receita,
      contaId: conta.id,
      confirmado: true,
      despesaFixa: true,
    });

    const antes = await repo.listarLancamentos(2026, 4);
    expect(antes.itens).toHaveLength(0);

    const inicio = await repo.listarLancamentos(2026, 5);
    expect(inicio.itens).toHaveLength(1);
    expect(inicio.itens[0].lancamento.confirmado).toBe(true);

    const mesSeguinte = await repo.listarLancamentos(2026, 6);
    expect(mesSeguinte.itens).toHaveLength(1);
    expect(mesSeguinte.itens[0].lancamento.confirmado).toBe(false);

    // Mês além dos 24 gerados inicialmente é criado sob demanda
    const futuro = await repo.listarLancamentos(2028, 7);
    expect(futuro.itens).toHaveLength(1);

    db.fechar();
  });

  it('editar "este e os próximos" propaga campos alterados exceto Pago', async () => {
    const { db, repo } = await criarAmbiente();
    const conta = (await repo.listarContas())[0];

    await repo.salvarLancamento({
      descricao: 'Internet',
      valor: 10000,
      data: criarDataLocal(2026, 1, 10),
      tipo: TipoLancamento.Despesa,
      contaId: conta.id,
      confirmado: false,
      despesaFixa: true,
    });

    const fev = (await repo.listarLancamentos(2026, 2)).itens[0].lancamento;
    expect(await repo.temOcorrenciasPosteriores(fev.id!)).toBe(true);

    await repo.salvarLancamento(
      { ...fev, descricao: 'Fibra', valor: 12000, confirmado: true },
      true,
    );

    const jan = (await repo.listarLancamentos(2026, 1)).itens[0].lancamento;
    const fevAtual = (await repo.listarLancamentos(2026, 2)).itens[0].lancamento;
    const mar = (await repo.listarLancamentos(2026, 3)).itens[0].lancamento;

    expect(jan.descricao).toBe('Internet');
    expect(jan.valor).toBe(10000);
    expect(fevAtual.descricao).toBe('Fibra');
    expect(fevAtual.valor).toBe(12000);
    expect(fevAtual.confirmado).toBe(true);
    expect(mar.descricao).toBe('Fibra');
    expect(mar.valor).toBe(12000);
    expect(mar.confirmado).toBe(false);

    db.fechar();
  });

  it('excluir fixo (apenas este / este e os próximos) não recria o mês excluído', async () => {
    const { db, repo } = await criarAmbiente();
    const conta = (await repo.listarContas())[0];

    await repo.salvarLancamento({
      descricao: 'Academia',
      valor: 9000,
      data: criarDataLocal(2026, 1, 5),
      tipo: TipoLancamento.Despesa,
      contaId: conta.id,
      confirmado: false,
      despesaFixa: true,
    });

    const fev = (await repo.listarLancamentos(2026, 2)).itens[0].lancamento;
    await repo.excluirLancamento(fev.id!, false);
    expect((await repo.listarLancamentos(2026, 2)).itens).toHaveLength(0);
    expect((await repo.listarLancamentos(2026, 3)).itens).toHaveLength(1);

    const abr = (await repo.listarLancamentos(2026, 4)).itens[0].lancamento;
    await repo.excluirLancamento(abr.id!, true);
    expect((await repo.listarLancamentos(2026, 4)).itens).toHaveLength(0);
    expect((await repo.listarLancamentos(2026, 5)).itens).toHaveLength(0);
    expect((await repo.listarLancamentos(2029, 1)).itens).toHaveLength(0);

    db.fechar();
  });

  it('paga fatura do cartão no mês e permite desfazer', async () => {
    const { db, repo } = await criarAmbiente();
    await repo.salvarCartao({
      nome: 'Ourocard',
      cor: '#f97316',
      arquivado: false,
      diaFechamento: 30,
      diaVencimento: 10,
    });
    const cartao = (await repo.listarCartoes())[0];

    await repo.salvarLancamento({
      descricao: 'Mercado',
      valor: 20000,
      data: criarDataLocal(2026, 10, 15), // entra na fatura de nov/2026
      tipo: TipoLancamento.Despesa,
      cartaoId: cartao.id,
      confirmado: false,
      despesaFixa: false,
    });

    const ids = await repo.pagarFaturaDoMes(cartao.id!, 2026, 11);
    expect(ids).toHaveLength(1);
    expect((await repo.listarLancamentos(2026, 11)).itens[0].lancamento.confirmado).toBe(
      true,
    );

    await repo.marcarPendentes(ids);
    expect((await repo.listarLancamentos(2026, 11)).itens[0].lancamento.confirmado).toBe(
      false,
    );

    db.fechar();
  });

  it('protege exclusão de categoria padrão e subcategoria com pai arquivado', async () => {
    const { db, repo } = await criarAmbiente();
    const pais = await repo.listarCategorias(TipoCategoria.Despesa);
    const carro = pais.find((c) => c.nome === 'Carro')!;

    await expect(repo.excluirCategoria(carro.id!)).rejects.toThrow(RegraNegocioError);

    await repo.salvarCategoria({
      nome: 'Combustível',
      tipo: TipoCategoria.Despesa,
      icone: 'bi-fuel-pump',
      cor: carro.cor,
      paiId: carro.id,
      arquivada: false,
      ehPadrao: false,
    });
    const sub = (await repo.listarCategorias(TipoCategoria.Despesa))
      .find((c) => c.id === carro.id)!
      .subcategorias![0];

    await repo.arquivarCategoria(carro.id!);
    await repo.arquivarCategoria(sub.id!);
    await expect(repo.reativarCategoria(sub.id!)).rejects.toThrow(RegraNegocioError);

    db.fechar();
  });
});
