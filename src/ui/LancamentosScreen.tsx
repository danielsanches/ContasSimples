import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { TipoLancamento } from '../model/types';
import { useLancamentosViewModel } from '../viewmodel/useLancamentosViewModel';
import { FaixaDestaque, IconeCategoria, SeletorMes } from './componentes';
import { ListaLancamentosPorDia } from './ListaLancamentosPorDia';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { formatarMoeda } from './util';

export function LancamentosScreen() {
  const vm = useLancamentosViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <View
        style={[
          estilos.topo,
          { backgroundColor: paleta.superficie, borderBottomColor: paleta.borda },
        ]}
      >
        {vm.buscando ? (
          <TextInput
            autoFocus
            value={vm.filtro}
            onChangeText={vm.definirFiltro}
            placeholder="Buscar lançamentos..."
            placeholderTextColor={paleta.textoSuave}
            style={[estilos.campoBusca, { color: paleta.texto }]}
          />
        ) : (
          <Text style={[estilos.titulo, { color: paleta.texto }]}>Lançamentos</Text>
        )}
        <Pressable onPress={vm.alternarBusca} hitSlop={8}>
          <MaterialIcons
            name={vm.buscando ? 'close' : 'search'}
            size={24}
            color={paleta.texto}
          />
        </Pressable>
      </View>

      {!vm.dados ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={paleta.primaria} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={estilos.lista}>
          <SeletorMes ano={vm.ano} mes={vm.mes} aoMudar={vm.trocarMes} />

          <FaixaDestaque>
            <View style={estilos.resumoTopo}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.rotuloClaro}>Saldo atual</Text>
                <Text style={estilos.valorPrincipal}>
                  {formatarMoeda(vm.dados.resumo.saldo)}
                </Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={estilos.rotuloClaro}>Previsto</Text>
                <Text style={estilos.valorPrevisto}>
                  {formatarMoeda(vm.dados.resumo.previsto)}
                </Text>
              </View>
            </View>

            <View style={estilos.resumoLinha}>
              <View style={{ flex: 1 }}>
                <Text style={estilos.rotuloClaro}>Receitas</Text>
                <Text style={estilos.valorMini}>
                  {formatarMoeda(vm.dados.resumo.receitaRealizada)}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={estilos.rotuloClaro}>Despesas</Text>
                <Text style={estilos.valorMini}>
                  {formatarMoeda(vm.dados.resumo.despesaRealizada)}
                </Text>
              </View>
            </View>

            {vm.dados.resumo.saldoAnterior !== 0 ? (
              <Text style={estilos.saldoAnt}>
                Saldo anterior: {formatarMoeda(vm.dados.resumo.saldoAnterior)}
              </Text>
            ) : null}
          </FaixaDestaque>

          {vm.dados.itens.length === 0 ? (
            <View style={estilos.vazioBox}>
              <MaterialIcons name="receipt-long" size={44} color={paleta.textoSuave} />
              <Text style={[estilos.vazioTexto, { color: paleta.textoSuave }]}>
                Nenhum lançamento neste mês.
              </Text>
            </View>
          ) : (
            <>
              {vm.separados.cartoes.length > 0 ? (
                <View style={{ gap: 8 }}>
                  <Text style={[estilos.secaoLabel, { color: paleta.textoSuave }]}>
                    CARTÕES DE CRÉDITO
                  </Text>
                  <View
                    style={[
                      estilos.card,
                      { backgroundColor: paleta.superficie, borderColor: paleta.borda },
                    ]}
                  >
                    {vm.separados.cartoes.map((grupo, idx) => (
                      <Pressable
                        key={grupo.cartao.id ?? idx}
                        onPress={() =>
                          nav.abrir({
                            tipo: 'cartaoMes',
                            cartao: grupo.cartao,
                            ano: vm.ano,
                            mes: vm.mes,
                          })
                        }
                        style={[
                          estilos.cartaoLinha,
                          idx > 0 && {
                            borderTopWidth: StyleSheet.hairlineWidth,
                            borderTopColor: paleta.borda,
                          },
                        ]}
                      >
                        <IconeCategoria
                          icone="bi-credit-card"
                          cor={grupo.cartao.cor}
                          tamanho={40}
                        />
                        <View style={{ flex: 1 }}>
                          <Text style={[estilos.cartaoNome, { color: paleta.texto }]}>
                            {grupo.cartao.nome}
                          </Text>
                          <Text style={[estilos.cartaoSub, { color: paleta.textoSuave }]}>
                            {grupo.itens.length}{' '}
                            {grupo.itens.length === 1 ? 'lançamento' : 'lançamentos'}
                            {grupo.pendentes > 0
                              ? ` • ${grupo.pendentes} ${
                                  grupo.pendentes === 1 ? 'pendente' : 'pendentes'
                                }`
                              : ''}
                          </Text>
                        </View>
                        <Text style={[estilos.cartaoTotal, { color: paleta.corDespesa }]}>
                          - {formatarMoeda(grupo.total)}
                        </Text>
                        <MaterialIcons
                          name="chevron-right"
                          size={22}
                          color={paleta.textoSuave}
                        />
                      </Pressable>
                    ))}
                  </View>
                </View>
              ) : null}

              {vm.separados.outros.length > 0 ? (
                <ListaLancamentosPorDia itens={vm.separados.outros} />
              ) : null}
            </>
          )}
        </ScrollView>
      )}

      <Pressable
        style={[estilos.fab, { backgroundColor: paleta.primaria }]}
        onPress={() =>
          nav.abrir({ tipo: 'lancamentoForm', tipoLancamento: TipoLancamento.Despesa })
        }
      >
        <MaterialIcons name="add" size={24} color="#FFFFFF" />
        <Text style={estilos.fabTexto}>Novo</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  topo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 12,
  },
  titulo: { flex: 1, fontSize: 19, fontWeight: '700' },
  campoBusca: { flex: 1, fontSize: 16, paddingVertical: 2 },
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lista: { paddingHorizontal: 16, paddingBottom: 96, gap: 16 },
  resumoTopo: { flexDirection: 'row', alignItems: 'flex-end' },
  rotuloClaro: { color: 'rgba(255,255,255,0.78)', fontSize: 12 },
  valorPrincipal: { color: '#FFFFFF', fontSize: 28, fontWeight: '800' },
  valorPrevisto: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  resumoLinha: { flexDirection: 'row', marginTop: 14, gap: 12 },
  valorMini: { color: '#FFFFFF', fontSize: 14, fontWeight: '700', marginTop: 2 },
  saldoAnt: { color: 'rgba(255,255,255,0.8)', fontSize: 11, marginTop: 10 },
  vazioBox: { alignItems: 'center', paddingVertical: 48, gap: 8 },
  vazioTexto: { fontSize: 14 },
  secaoLabel: { fontSize: 12, fontWeight: '700', letterSpacing: 0.8, marginLeft: 4 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  cartaoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    gap: 12,
  },
  cartaoNome: { fontSize: 15, fontWeight: '600' },
  cartaoSub: { fontSize: 12, marginTop: 2 },
  cartaoTotal: { fontSize: 14, fontWeight: '700' },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: 28,
    elevation: 4,
  },
  fabTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
