import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Cartao,
  cartaoTemFatura,
  clamp,
  criarDataLocal,
  diasNoMes,
  fechamentoDaFatura,
  nomeMes,
} from '../model/types';
import { useCartaoMesViewModel } from '../viewmodel/useCartaoMesViewModel';
import { CabecalhoTela, FaixaDestaque, SeletorMes } from './componentes';
import { ListaLancamentosPorDia } from './ListaLancamentosPorDia';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { confirmarAlerta, formatarDiaMes, formatarMoeda } from './util';

export function CartaoMesScreen({
  cartao,
  ano,
  mes,
}: {
  cartao: Cartao;
  ano: number;
  mes: number;
}) {
  const vm = useCartaoMesViewModel(cartao, ano, mes);
  const { paleta } = useTema();
  const nav = useNavegacao();

  const pagarFatura = async () => {
    const g = vm.grupo;
    if (!g || g.pendentes === 0) return;
    const ok = await confirmarAlerta(
      'Pagar fatura',
      `Marcar como pagas as ${g.pendentes} ${
        g.pendentes === 1 ? 'compra pendente' : 'compras pendentes'
      } (${formatarMoeda(g.totalPendente)}) de ${cartao.nome} em ${nomeMes(
        vm.mes,
      )} de ${vm.ano}?`,
      'Pagar fatura',
    );
    if (!ok) return;

    const ids = await vm.pagarFatura();
    Alert.alert(
      'Fatura paga',
      ids.length === 1
        ? 'Fatura paga (1 compra).'
        : `Fatura paga (${ids.length} compras).`,
      [
        { text: 'Desfazer', onPress: () => void vm.desfazerPagamento(ids) },
        { text: 'OK' },
      ],
    );
  };

  const vencimento = cartaoTemFatura(cartao)
    ? criarDataLocal(
        vm.ano,
        vm.mes,
        clamp(cartao.diaVencimento!, 1, diasNoMes(vm.ano, vm.mes)),
      )
    : null;
  const fechamento = vencimento ? fechamentoDaFatura(cartao, vencimento) : null;

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <CabecalhoTela titulo={cartao.nome} aoVoltar={nav.voltar} />

      {!vm.grupo ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={paleta.primaria} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={estilos.lista}>
          <SeletorMes ano={vm.ano} mes={vm.mes} aoMudar={vm.trocarMes} />

          <FaixaDestaque cor={cartao.cor}>
            <View style={estilos.cabecalhoCard}>
              <MaterialIcons name="credit-card" size={20} color="#FFFFFF" />
              <Text style={estilos.subCard}>
                {cartao.nome} • {nomeMes(vm.mes)} de {vm.ano}
              </Text>
              {vm.grupo.itens.length > 0 ? (
                <View style={estilos.statusPill}>
                  <Text style={estilos.statusTexto}>
                    {vm.grupo.pendentes > 0 ? 'Em aberto' : 'Paga'}
                  </Text>
                </View>
              ) : null}
            </View>

            {fechamento && vencimento ? (
              <Text style={estilos.datasFatura}>
                Fechou em {formatarDiaMes(fechamento)} • Vence em{' '}
                {formatarDiaMes(vencimento)}
              </Text>
            ) : null}

            <Text style={estilos.rotuloTotal}>
              {cartaoTemFatura(cartao) ? 'Valor da fatura' : 'Total lançado no mês'}
            </Text>
            <Text style={estilos.valorTotal}>{formatarMoeda(vm.grupo.total)}</Text>

            <View style={estilos.miniRow}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.miniRotulo}>Pago</Text>
                <Text style={estilos.miniValor}>{formatarMoeda(vm.grupo.totalPago)}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.miniRotulo}>Pendente</Text>
                <Text style={estilos.miniValor}>
                  {formatarMoeda(vm.grupo.totalPendente)}
                </Text>
              </View>
            </View>
          </FaixaDestaque>

          {vm.grupo.pendentes > 0 ? (
            <Pressable
              onPress={pagarFatura}
              style={[estilos.botaoPagar, { backgroundColor: paleta.primaria }]}
            >
              <MaterialIcons name="payments" size={20} color="#FFFFFF" />
              <Text style={estilos.botaoPagarTexto}>
                Pagar fatura • {formatarMoeda(vm.grupo.totalPendente)}
              </Text>
            </Pressable>
          ) : null}

          {vm.grupo.itens.length === 0 ? (
            <View style={estilos.vazio}>
              <MaterialIcons name="credit-card-off" size={44} color={paleta.textoSuave} />
              <Text style={{ color: paleta.textoSuave }}>
                Nenhuma compra neste mês.
              </Text>
            </View>
          ) : (
            <ListaLancamentosPorDia itens={vm.grupo.itens} mostrarOrigem={false} />
          )}
        </ScrollView>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lista: { paddingHorizontal: 16, paddingBottom: 32, gap: 14 },
  cabecalhoCard: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  subCard: { flex: 1, color: 'rgba(255,255,255,0.85)', fontWeight: '600' },
  statusPill: {
    backgroundColor: 'rgba(255,255,255,0.22)',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 12,
  },
  statusTexto: { color: '#FFFFFF', fontSize: 11, fontWeight: '700' },
  datasFatura: { color: 'rgba(255,255,255,0.82)', fontSize: 12, marginTop: 8 },
  rotuloTotal: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 14 },
  valorTotal: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 2 },
  miniRow: { flexDirection: 'row', marginTop: 14, gap: 12 },
  miniRotulo: { color: 'rgba(255,255,255,0.8)', fontSize: 11 },
  miniValor: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 2 },
  botaoPagar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
  },
  botaoPagarTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  vazio: { alignItems: 'center', paddingVertical: 48, gap: 8 },
});
