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
import { GraficoRosca } from './GraficoRosca';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { formatarMoeda } from './util';

function saudacaoAtual(): { texto: string; icone: string } {
  const h = new Date().getHours();
  if (h >= 5 && h < 12) return { texto: 'Bom dia', icone: 'wb-sunny' };
  if (h >= 12 && h < 18) return { texto: 'Boa tarde', icone: 'wb-cloudy' };
  return { texto: 'Boa noite', icone: 'nights-stay' };
}

export function HomeScreen() {
  const vm = useHomeViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();
  const hoje = new Date();
  const saldo = vm.receitas - vm.despesas;
  const saudacao = saudacaoAtual();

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
        <RefreshControl
          refreshing={false}
          onRefresh={vm.carregar}
          tintColor={paleta.primaria}
        />
      }
    >
      <FaixaDestaque cor="#0F8A5F">
        <View style={estilos.saudacaoRow}>
          <MaterialIcons name={saudacao.icone as any} size={18} color="#FDE047" />
          <Text style={estilos.saudacao}>{saudacao.texto}</Text>
        </View>
        <Text style={estilos.nome}>{vm.nome}</Text>

        <Text style={estilos.mes}>
          Resultado de {nomeMes(hoje.getMonth() + 1)} de {hoje.getFullYear()}
        </Text>
        <Text style={estilos.valorSaldo}>{formatarMoeda(saldo)}</Text>

        <View style={estilos.resumoRow}>
          <View style={estilos.resumoBox}>
            <View style={estilos.miniCirculo}>
              <MaterialIcons name="north-east" size={16} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.resumoRotulo}>Receitas</Text>
              <Text style={estilos.resumoValor} numberOfLines={1} adjustsFontSizeToFit>
                {formatarMoeda(vm.receitas)}
              </Text>
            </View>
          </View>

          <View style={estilos.resumoBox}>
            <View style={estilos.miniCirculo}>
              <MaterialIcons name="south-west" size={16} color="#FFFFFF" />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={estilos.resumoRotulo}>Despesas</Text>
              <Text style={estilos.resumoValor} numberOfLines={1} adjustsFontSizeToFit>
                {formatarMoeda(vm.despesas)}
              </Text>
            </View>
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
          <View
            style={[
              estilos.atalhoCirculo,
              { backgroundColor: `${paleta.corDespesa}24` },
            ]}
          >
            <MaterialIcons name="south-west" size={22} color={paleta.corDespesa} />
          </View>
          <Text style={[estilos.atalhoTexto, { color: paleta.texto }]}>Despesa</Text>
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
          <View
            style={[
              estilos.atalhoCirculo,
              { backgroundColor: `${paleta.corReceita}24` },
            ]}
          >
            <MaterialIcons name="north-east" size={22} color={paleta.corReceita} />
          </View>
          <Text style={[estilos.atalhoTexto, { color: paleta.texto }]}>Receita</Text>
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
          <View style={{ padding: 12, gap: 6 }}>
            <GraficoRosca
              fatias={vm.gastos.map((g) => ({ valor: g.valor, cor: g.cor }))}
              rotulo="Total"
              total={vm.despesas}
            />
            {vm.gastos.slice(0, 6).map((g) => (
              <View key={g.id} style={estilos.gastoRow}>
                <IconeCategoria icone={g.icone} cor={g.cor} tamanho={38} />
                <View style={{ flex: 1 }}>
                  <View style={estilos.gastoHeader}>
                    <Text
                      style={[estilos.gastoNome, { color: paleta.texto }]}
                      numberOfLines={1}
                    >
                      {g.nome}
                    </Text>
                    <Text style={[estilos.gastoValor, { color: paleta.texto }]}>
                      {formatarMoeda(g.valor)}
                    </Text>
                  </View>
                  <View style={estilos.gastoBarraRow}>
                    <View
                      style={[
                        estilos.barraFundo,
                        { backgroundColor: `${g.cor}26` },
                      ]}
                    >
                      <View
                        style={[
                          estilos.barraPreenchida,
                          {
                            backgroundColor: g.cor,
                            width: `${Math.min(100, Math.max(3, g.percentual))}%`,
                          },
                        ]}
                      />
                    </View>
                    <Text style={[estilos.gastoPct, { color: paleta.textoSuave }]}>
                      {g.percentual.toFixed(1).replace('.', ',')}%
                    </Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  container: { padding: 16, gap: 18, paddingBottom: 32 },
  saudacaoRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  saudacao: { color: 'rgba(255,255,255,0.88)', fontSize: 14, fontWeight: '500' },
  nome: { color: '#FFFFFF', fontSize: 22, fontWeight: '800', marginTop: 2 },
  mes: { color: 'rgba(255,255,255,0.8)', fontSize: 13, marginTop: 14 },
  valorSaldo: { color: '#FFFFFF', fontSize: 32, fontWeight: '800', marginTop: 2 },
  resumoRow: { flexDirection: 'row', marginTop: 16, gap: 10 },
  resumoBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderRadius: 14,
    padding: 10,
  },
  miniCirculo: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resumoRotulo: { color: 'rgba(255,255,255,0.82)', fontSize: 11 },
  resumoValor: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 1 },
  atalhosRow: { flexDirection: 'row', gap: 12 },
  atalho: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 16,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
  },
  atalhoCirculo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  atalhoTexto: { fontSize: 14, fontWeight: '700' },
  secaoTitulo: { fontSize: 17, fontWeight: '700' },
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  vazio: { padding: 24, textAlign: 'center', fontSize: 14 },
  gastoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  gastoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
  },
  gastoNome: { fontSize: 15, fontWeight: '600', flex: 1 },
  gastoValor: { fontSize: 14, fontWeight: '700' },
  gastoBarraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 6,
  },
  barraFundo: { flex: 1, height: 6, borderRadius: 3, overflow: 'hidden' },
  barraPreenchida: { height: 6, borderRadius: 3 },
  gastoPct: { fontSize: 12, minWidth: 42, textAlign: 'right' },
});
