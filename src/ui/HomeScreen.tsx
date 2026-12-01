import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { TipoLancamento, nomeMes } from '../model/types';
import { useHomeViewModel } from '../viewmodel/useHomeViewModel';
import { FaixaDestaque, IconeCategoria } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { formatarMoeda } from './util';

function saudacaoAtual(): string {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return 'Bom dia';
  if (h >= 12 && h < 18) return 'Boa tarde';
  return 'Boa noite';
}

export function HomeScreen() {
  const vm = useHomeViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();
  const hoje = new Date();
  const saldo = vm.receitas - vm.despesas;

  if (!vm.pronto) {
    return (
      <View style={[estilos.centro, { backgroundColor: paleta.fundo }]}>
        <ActivityIndicator size="large" color={paleta.primaria} />
      </View>
    );
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: paleta.fundo }}
      contentContainerStyle={estilos.container}
      refreshControl={
        <RefreshControl refreshing={false} onRefresh={vm.carregar} tintColor={paleta.primaria} />
      }
    >
      <FaixaDestaque>
        <Text style={estilos.saudacao}>
          {saudacaoAtual()}, {vm.nome}
        </Text>
        <Text style={estilos.mes}>
          {nomeMes(hoje.getMonth() + 1)} de {hoje.getFullYear()}
        </Text>
        <Text style={estilos.rotuloSaldo}>Saldo do mês</Text>
        <Text style={estilos.valorSaldo}>{formatarMoeda(saldo)}</Text>

        <View style={estilos.resumoRow}>
          <View style={estilos.resumoItem}>
            <Text style={estilos.resumoRotulo}>Receitas</Text>
            <Text style={estilos.resumoValor}>{formatarMoeda(vm.receitas)}</Text>
          </View>
          <View style={estilos.resumoItem}>
            <Text style={estilos.resumoRotulo}>Despesas</Text>
            <Text style={estilos.resumoValor}>{formatarMoeda(vm.despesas)}</Text>
          </View>
        </View>
      </FaixaDestaque>

      <View style={estilos.atalhosRow}>
        <Pressable
          style={[
            estilos.atalho,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
          onPress={() =>
            nav.abrir({ tipo: 'lancamentoForm', tipoLancamento: TipoLancamento.Despesa })
          }
        >
          <MaterialIcons name="south-west" size={22} color={paleta.corDespesa} />
          <Text style={[estilos.atalhoTexto, { color: paleta.texto }]}>Nova despesa</Text>
        </Pressable>

        <Pressable
          style={[
            estilos.atalho,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
          onPress={() =>
            nav.abrir({ tipo: 'lancamentoForm', tipoLancamento: TipoLancamento.Receita })
          }
        >
          <MaterialIcons name="north-east" size={22} color={paleta.corReceita} />
          <Text style={[estilos.atalhoTexto, { color: paleta.texto }]}>Nova receita</Text>
        </Pressable>
      </View>

      <Text style={[estilos.secaoTitulo, { color: paleta.texto }]}>
        Maiores gastos do mês
      </Text>

      <View
        style={[
          estilos.card,
          { backgroundColor: paleta.superficie, borderColor: paleta.borda },
        ]}
      >
        {vm.gastos.length === 0 ? (
          <Text style={[estilos.vazio, { color: paleta.textoSuave }]}>
            Nenhum gasto registrado neste mês.
          </Text>
        ) : (
          vm.gastos.slice(0, 5).map((g, idx) => (
            <View
              key={g.id}
              style={[
                estilos.gastoRow,
                idx > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: paleta.borda,
                },
              ]}
            >
              <IconeCategoria icone={g.icone} cor={g.cor} tamanho={36} />
              <View style={{ flex: 1 }}>
                <Text style={[estilos.gastoNome, { color: paleta.texto }]}>{g.nome}</Text>
                <View
                  style={[
                    estilos.barraFundo,
                    { backgroundColor: paleta.superficieSecundaria },
                  ]}
                >
                  <View
                    style={[
                      estilos.barraPreenchida,
                      {
                        backgroundColor: g.cor,
                        width: `${Math.min(100, Math.max(4, g.percentual))}%`,
                      },
                    ]}
                  />
                </View>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[estilos.gastoValor, { color: paleta.texto }]}>
                  {formatarMoeda(g.valor)}
                </Text>
                <Text style={[estilos.gastoPct, { color: paleta.textoSuave }]}>
                  {g.percentual.toFixed(1).replace('.', ',')}%
                </Text>
              </View>
            </View>
          ))
        )}
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 16, gap: 18, paddingBottom: 32 },
  saudacao: { color: '#FFFFFF', fontSize: 18, fontWeight: '700' },
  mes: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 2 },
  rotuloSaldo: { color: 'rgba(255,255,255,0.8)', fontSize: 12, marginTop: 14 },
  valorSaldo: { color: '#FFFFFF', fontSize: 30, fontWeight: '800', marginTop: 2 },
  resumoRow: { flexDirection: 'row', marginTop: 14, gap: 16 },
  resumoItem: { flex: 1 },
  resumoRotulo: { color: 'rgba(255,255,255,0.8)', fontSize: 11 },
  resumoValor: { color: '#FFFFFF', fontSize: 15, fontWeight: '700', marginTop: 2 },
  atalhosRow: { flexDirection: 'row', gap: 12 },
  atalho: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  atalhoTexto: { fontSize: 14, fontWeight: '700' },
  secaoTitulo: { fontSize: 16, fontWeight: '700' },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  vazio: { padding: 24, textAlign: 'center', fontSize: 14 },
  gastoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 12,
  },
  gastoNome: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  barraFundo: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barraPreenchida: { height: 6, borderRadius: 3 },
  gastoValor: { fontSize: 13, fontWeight: '700' },
  gastoPct: { fontSize: 11, marginTop: 2 },
});
