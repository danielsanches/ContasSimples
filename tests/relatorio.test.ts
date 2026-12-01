import { describe, expect, it } from 'vitest';

import { criarServicos } from '../src/model/servicos';
import {
  TipoCategoria,
  TipoLancamento,
  criarDataLocal,
  separarCartoes,
} from '../src/model/types';
import { calcularTextoMesCartao } from '../src/viewmodel/useLancamentoFormViewModel';
import { NodeSqliteAdapter } from './nodeDb';

describe('Relatórios e helpers de ViewModel', () => {
  it('alterna relatório entre data da fatura e data da compra', async () => {
    const db = new NodeSqliteAdapter();
    const s = await criarServicos(db, 'Daniel');

    await s.repo.salvarCartao({
      nome: 'Ourocard',
      cor: '#f97316',
      arquivado: false,
      diaFechamento: 30,
      diaVencimento: 10,
    });
    const cartao = (await s.repo.listarCartoes())[0];
    const cat = (await s.repo.listarCategorias(TipoCategoria.Despesa))[0];

    await s.repo.salvarLancamento({
      descricao: 'Restaurante',
      valor: 15000,
      data: criarDataLocal(2026, 10, 15), // fatura em nov/2026
      tipo: TipoLancamento.Despesa,
      cartaoId: cartao.id,
      categoriaId: cat.id,
      confirmado: false,
      despesaFixa: false,
    });

    const relOutFatura = await s.relatorio.obter(2026, 10, { baseCartao: 'fatura' });
    const relNovFatura = await s.relatorio.obter(2026, 11, { baseCartao: 'fatura' });
    const relOutCompra = await s.relatorio.obter(2026, 10, { baseCartao: 'compra' });

    expect(relOutFatura.totalDespesas).toBe(0);
    expect(relNovFatura.totalDespesas).toBe(15000);
    expect(relOutCompra.totalDespesas).toBe(15000);
    expect(relOutCompra.despesas[0].percentual).toBe(100);
    expect(relOutCompra.evolucaoDespesas.mensal.labels).toHaveLength(6);

    db.fechar();
  });

  it('calcularTextoMesCartao e separarCartoes funcionam para a camada ViewModel', async () => {
    const db = new NodeSqliteAdapter();
    const s = await criarServicos(db, 'Daniel');

    await s.repo.salvarCartao({
      nome: 'Ourocard',
      cor: '#f97316',
      arquivado: false,
      diaFechamento: 30,
      diaVencimento: 10,
    });
    const cartao = (await s.repo.listarCartoes())[0];
    const conta = (await s.repo.listarContas())[0];

    expect(
      calcularTextoMesCartao({
        tipo: TipoLancamento.Despesa,
        cartao,
        data: criarDataLocal(2026, 10, 15),
      }),
    ).toBe('Será lançado em Novembro de 2026 (vencimento 10/11)');

    await s.repo.salvarLancamento({
      descricao: 'Compra cartão',
      valor: 8000,
      data: criarDataLocal(2026, 10, 15), // fatura nov/2026
      tipo: TipoLancamento.Despesa,
      cartaoId: cartao.id,
      confirmado: false,
      despesaFixa: false,
    });
    await s.repo.salvarLancamento({
      descricao: 'Pix',
      valor: 2000,
      data: criarDataLocal(2026, 11, 2),
      tipo: TipoLancamento.Despesa,
      contaId: conta.id,
      confirmado: true,
      despesaFixa: false,
    });

    const nov = await s.repo.listarLancamentos(2026, 11);
    const sep = separarCartoes(nov.itens, [cartao]);
    expect(sep.cartoes).toHaveLength(1);
    expect(sep.cartoes[0].total).toBe(8000);
    expect(sep.cartoes[0].pendentes).toBe(1);
    expect(sep.outros).toHaveLength(1);
    expect(sep.outros[0].lancamento.descricao).toBe('Pix');

    db.fechar();
  });
});
