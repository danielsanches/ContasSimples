import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { RelCategoria, RelFiltros } from '../model/types';
import {
  PeriodoEvolucao,
  useRelatoriosViewModel,
} from '../viewmodel/useRelatoriosViewModel';
import {
  BotaoSegmentado,
  CabecalhoTela,
  IconeCategoria,
  SeletorMes,
} from './componentes';
import { GraficoRosca } from './GraficoRosca';
import { useTema } from './tema';
import { formatarMoeda } from './util';

export function RelatoriosScreen() {
  const vm = useRelatoriosViewModel();
  const { paleta } = useTema();
  const [expandida, setExpandida] = useState<number | null>(null);
  const [modalFiltros, setModalFiltros] = useState(false);
  const [rascunho, setRascunho] = useState<RelFiltros>(vm.filtros);

  const abrirFiltros = () => {
    setRascunho({ ...vm.filtros });
    setModalFiltros(true);
  };

  const aplicarFiltros = () => {
    vm.definirFiltros({ ...rascunho });
    setModalFiltros(false);
  };

  const limparFiltros = () => {
    const limpo: RelFiltros = {
      baseCartao: vm.filtros.baseCartao,
      categoriaPaiId: null,
      subCategoriaId: null,
      cartaoId: null,
      confirmado: null,
    };
    setRascunho(limpo);
    vm.definirFiltros(limpo);
    setModalFiltros(false);
  };

  const paiSelecionado =
    vm.pais.find((p) => p.id === rascunho.categoriaPaiId) ?? null;
  const subcategorias = paiSelecionado?.subcategorias ?? [];

  const escolherBase = () => {
    Alert.alert(
      'Base dos gastos de cartão',
      'Como deseja agrupar os gastos de cartão nos relatórios?',
      [
        {
          text: 'Data da fatura (padrão)',
          onPress: () => void vm.definirBaseCartao('fatura'),
        },
        {
          text: 'Data da compra',
          onPress: () => void vm.definirBaseCartao('compra'),
        },
        { text: 'Cancelar', style: 'cancel' },
      ],
    );
  };

  const totaisGrafico = vm.grafico
    ? vm.grafico.labels.map((label, idx) => ({
        label,
        valor: vm.grafico!.series.reduce((s, serie) => s + (serie.valores[idx] ?? 0), 0),
      }))
    : [];
  const maxGrafico = Math.max(1, ...totaisGrafico.map((p) => p.valor));

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <CabecalhoTela
        titulo="Relatórios"
        direita={
          <Pressable onPress={abrirFiltros} hitSlop={8} style={{ position: 'relative' }}>
            <MaterialIcons name="filter-list" size={24} color={paleta.texto} />
            {vm.temFiltro ? (
              <View
                style={{
                  position: 'absolute',
                  top: -2,
                  right: -2,
                  width: 9,
                  height: 9,
                  borderRadius: 5,
                  backgroundColor: paleta.primaria,
                }}
              />
            ) : null}
          </Pressable>
        }
      />

      {!vm.rel ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={paleta.primaria} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={estilos.lista}>
          <SeletorMes ano={vm.ano} mes={vm.mes} aoMudar={vm.trocarMes} />

          <Pressable onPress={escolherBase} style={estilos.baseRow}>
            <MaterialIcons name="info-outline" size={18} color={paleta.textoSuave} />
            <Text style={[estilos.baseTexto, { color: paleta.textoSuave }]}>
              Gastos de cartão com base na{' '}
              <Text style={{ fontWeight: '700', textDecorationLine: 'underline' }}>
                {vm.filtros.baseCartao === 'fatura' ? 'data da fatura' : 'data da compra'}
              </Text>
            </Text>
          </Pressable>

          <View
            style={[
              estilos.card,
              estilos.totaisRow,
              { backgroundColor: paleta.superficie, borderColor: paleta.borda },
            ]}
          >
            <View style={estilos.totalCol}>
              <Text style={[estilos.totalLabel, { color: paleta.textoSuave }]}>Receitas</Text>
              <Text style={[estilos.totalValor, { color: paleta.corReceita }]}>
                {formatarMoeda(vm.rel.totalReceitas)}
              </Text>
            </View>
            <View style={estilos.totalCol}>
              <Text style={[estilos.totalLabel, { color: paleta.textoSuave }]}>Despesas</Text>
              <Text style={[estilos.totalValor, { color: paleta.corDespesa }]}>
                {formatarMoeda(vm.rel.totalDespesas)}
              </Text>
            </View>
            <View style={estilos.totalCol}>
              <Text style={[estilos.totalLabel, { color: paleta.textoSuave }]}>Saldo</Text>
              <Text
                style={[
                  estilos.totalValor,
                  {
                    color:
                      vm.rel.saldoLiquido < 0 ? paleta.corDespesa : paleta.corReceita,
                  },
                ]}
              >
                {formatarMoeda(vm.rel.saldoLiquido)}
              </Text>
            </View>
          </View>

          <BotaoSegmentado
            opcoes={[
              { valor: true, rotulo: 'Despesas' },
              { valor: false, rotulo: 'Receitas' },
            ]}
            selecionado={vm.despesas}
            aoSelecionar={vm.definirDespesas}
          />

          {vm.itens.length === 0 ? (
            <Text style={[estilos.vazio, { color: paleta.textoSuave }]}>
              Sem dados para o período.
            </Text>
          ) : (
            <>
              <View
                style={[
                  estilos.card,
                  {
                    backgroundColor: paleta.superficie,
                    borderColor: paleta.borda,
                    paddingTop: 12,
                  },
                ]}
              >
                <GraficoRosca
                  fatias={vm.itens.map((c) => ({ valor: c.valor, cor: c.cor }))}
                  rotulo={vm.despesas ? 'Despesas' : 'Receitas'}
                  total={vm.total}
                />
                {vm.itens.map((cat: RelCategoria, idx) => {
                  const aberta = expandida === cat.id;
                  return (
                    <View
                      key={cat.id}
                      style={
                        idx > 0
                          ? {
                              borderTopWidth: StyleSheet.hairlineWidth,
                              borderTopColor: paleta.borda,
                            }
                          : undefined
                      }
                    >
                      <Pressable
                        onPress={() => setExpandida(aberta ? null : cat.id)}
                        style={estilos.catLinha}
                      >
                        <IconeCategoria icone={cat.icone} cor={cat.cor} tamanho={38} />
                        <View style={{ flex: 1 }}>
                          <View
                            style={{
                              flexDirection: 'row',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <Text
                              style={[estilos.catNome, { color: paleta.texto, flex: 1 }]}
                              numberOfLines={1}
                            >
                              {cat.nome}
                            </Text>
                            <Text style={[estilos.catValor, { color: paleta.texto }]}>
                              {formatarMoeda(cat.valor)}
                            </Text>
                          </View>
                          <View
                            style={{
                              flexDirection: 'row',
                              alignItems: 'center',
                              gap: 10,
                              marginTop: 5,
                            }}
                          >
                            <View
                              style={[
                                estilos.barraFundo,
                                { flex: 1, backgroundColor: `${cat.cor}26` },
                              ]}
                            >
                              <View
                                style={[
                                  estilos.barraFill,
                                  {
                                    backgroundColor: cat.cor,
                                    width: `${Math.min(100, Math.max(3, cat.percentual))}%`,
                                  },
                                ]}
                              />
                            </View>
                            <Text style={[estilos.catPct, { color: paleta.textoSuave }]}>
                              {cat.percentual.toFixed(1).replace('.', ',')}%
                            </Text>
                          </View>
                        </View>
                        <MaterialIcons
                          name={aberta ? 'expand-less' : 'expand-more'}
                          size={22}
                          color={paleta.textoSuave}
                        />
                      </Pressable>

                      {aberta ? (
                        <View
                          style={[
                            estilos.detalhes,
                            { backgroundColor: paleta.superficieSecundaria },
                          ]}
                        >
                          {cat.subItens.map((sub, sIdx) => (
                            <View key={`${sub.nome}-${sIdx}`} style={{ gap: 4 }}>
                              <View style={estilos.subHeader}>
                                <Text
                                  style={[estilos.subNome, { color: paleta.texto }]}
                                >
                                  {sub.nome}
                                </Text>
                                <Text
                                  style={[estilos.subValor, { color: paleta.texto }]}
                                >
                                  {formatarMoeda(sub.valor)}
                                </Text>
                              </View>
                              {sub.lancamentos.map((l, lIdx) => (
                                <View key={lIdx} style={estilos.lancSubRow}>
                                  <Text
                                    style={[
                                      estilos.lancSubNome,
                                      { color: paleta.textoSuave },
                                    ]}
                                    numberOfLines={1}
                                  >
                                    {l.descricao}
                                  </Text>
                                  <Text
                                    style={[
                                      estilos.lancSubValor,
                                      { color: paleta.textoSuave },
                                    ]}
                                  >
                                    {formatarMoeda(l.valor)}
                                  </Text>
                                </View>
                              ))}
                            </View>
                          ))}
                        </View>
                      ) : null}
                    </View>
                  );
                })}
              </View>

              <Text style={[estilos.secaoTitulo, { color: paleta.texto }]}>Evolução</Text>
              <BotaoSegmentado<PeriodoEvolucao>
                opcoes={[
                  { valor: 'diario', rotulo: 'Diário' },
                  { valor: 'semanal', rotulo: 'Semanal' },
                  { valor: 'mensal', rotulo: 'Mensal' },
                ]}
                selecionado={vm.periodo}
                aoSelecionar={vm.definirPeriodo}
              />

              <View
                style={[
                  estilos.card,
                  {
                    backgroundColor: paleta.superficie,
                    borderColor: paleta.borda,
                    padding: 14,
                  },
                ]}
              >
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  <View style={estilos.barrasWrap}>
                    {totaisGrafico.map((p, i) => {
                      const altura = Math.max(4, Math.round((p.valor / maxGrafico) * 110));
                      return (
                        <View key={`${p.label}-${i}`} style={estilos.barraCol}>
                          <View style={estilos.barraTrack}>
                            <View
                              style={[
                                estilos.barraColFill,
                                {
                                  height: p.valor > 0 ? altura : 2,
                                  backgroundColor:
                                    p.valor > 0
                                      ? vm.despesas
                                        ? paleta.corDespesa
                                        : paleta.corReceita
                                      : paleta.borda,
                                },
                              ]}
                            />
                          </View>
                          <Text style={[estilos.barraLabel, { color: paleta.textoSuave }]}>
                            {p.label}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </ScrollView>
              </View>
            </>
          )}
        </ScrollView>
      )}

      <Modal visible={modalFiltros} transparent animationType="slide">
        <Pressable style={estilos.modalFundo} onPress={() => setModalFiltros(false)}>
          <Pressable
            style={[estilos.modalSheet, { backgroundColor: paleta.superficie }]}
            onPress={() => {}}
          >
            <ScrollView contentContainerStyle={{ gap: 14 }}>
              <Text style={[estilos.modalTitulo, { color: paleta.texto }]}>
                Filtros do relatório
              </Text>

              <View style={{ gap: 6 }}>
                <Text style={[estilos.filtroLabel, { color: paleta.textoSuave }]}>
                  Situação
                </Text>
                <BotaoSegmentado<string>
                  opcoes={[
                    { valor: 'todos', rotulo: 'Todos' },
                    { valor: 'pago', rotulo: 'Pagos' },
                    { valor: 'pendente', rotulo: 'Pendentes' },
                  ]}
                  selecionado={
                    rascunho.confirmado == null
                      ? 'todos'
                      : rascunho.confirmado
                        ? 'pago'
                        : 'pendente'
                  }
                  aoSelecionar={(v) =>
                    setRascunho((r) => ({
                      ...r,
                      confirmado: v === 'todos' ? null : v === 'pago',
                    }))
                  }
                />
              </View>

              <View style={{ gap: 6 }}>
                <Text style={[estilos.filtroLabel, { color: paleta.textoSuave }]}>
                  Categoria
                </Text>
                <View style={estilos.chipsWrap}>
                  <Pressable
                    onPress={() =>
                      setRascunho((r) => ({
                        ...r,
                        categoriaPaiId: null,
                        subCategoriaId: null,
                      }))
                    }
                    style={[
                      estilos.chip,
                      {
                        borderColor: paleta.borda,
                        backgroundColor:
                          rascunho.categoriaPaiId == null
                            ? paleta.primaria
                            : paleta.superficieSecundaria,
                      },
                    ]}
                  >
                    <Text
                      style={{
                        color:
                          rascunho.categoriaPaiId == null ? '#FFFFFF' : paleta.texto,
                        fontSize: 12,
                        fontWeight: '600',
                      }}
                    >
                      Todas
                    </Text>
                  </Pressable>
                  {vm.pais.map((p) => {
                    const ativa = rascunho.categoriaPaiId === p.id;
                    return (
                      <Pressable
                        key={p.id}
                        onPress={() =>
                          setRascunho((r) => ({
                            ...r,
                            categoriaPaiId: p.id!,
                            subCategoriaId: null,
                          }))
                        }
                        style={[
                          estilos.chip,
                          {
                            borderColor: paleta.borda,
                            backgroundColor: ativa
                              ? paleta.primaria
                              : paleta.superficieSecundaria,
                          },
                        ]}
                      >
                        <Text
                          style={{
                            color: ativa ? '#FFFFFF' : paleta.texto,
                            fontSize: 12,
                            fontWeight: '600',
                          }}
                        >
                          {p.nome}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </View>

              {subcategorias.length > 0 ? (
                <View style={{ gap: 6 }}>
                  <Text style={[estilos.filtroLabel, { color: paleta.textoSuave }]}>
                    Subcategoria
                  </Text>
                  <View style={estilos.chipsWrap}>
                    <Pressable
                      onPress={() =>
                        setRascunho((r) => ({ ...r, subCategoriaId: null }))
                      }
                      style={[
                        estilos.chip,
                        {
                          borderColor: paleta.borda,
                          backgroundColor:
                            rascunho.subCategoriaId == null
                              ? paleta.primaria
                              : paleta.superficieSecundaria,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color:
                            rascunho.subCategoriaId == null ? '#FFFFFF' : paleta.texto,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        Todas
                      </Text>
                    </Pressable>
                    {subcategorias.map((s) => {
                      const ativa = rascunho.subCategoriaId === s.id;
                      return (
                        <Pressable
                          key={s.id}
                          onPress={() =>
                            setRascunho((r) => ({ ...r, subCategoriaId: s.id! }))
                          }
                          style={[
                            estilos.chip,
                            {
                              borderColor: paleta.borda,
                              backgroundColor: ativa
                                ? paleta.primaria
                                : paleta.superficieSecundaria,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: ativa ? '#FFFFFF' : paleta.texto,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            {s.nome}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              {vm.cartoes.length > 0 ? (
                <View style={{ gap: 6 }}>
                  <Text style={[estilos.filtroLabel, { color: paleta.textoSuave }]}>
                    Cartão
                  </Text>
                  <View style={estilos.chipsWrap}>
                    <Pressable
                      onPress={() => setRascunho((r) => ({ ...r, cartaoId: null }))}
                      style={[
                        estilos.chip,
                        {
                          borderColor: paleta.borda,
                          backgroundColor:
                            rascunho.cartaoId == null
                              ? paleta.primaria
                              : paleta.superficieSecundaria,
                        },
                      ]}
                    >
                      <Text
                        style={{
                          color: rascunho.cartaoId == null ? '#FFFFFF' : paleta.texto,
                          fontSize: 12,
                          fontWeight: '600',
                        }}
                      >
                        Todos
                      </Text>
                    </Pressable>
                    {vm.cartoes.map((c) => {
                      const ativa = rascunho.cartaoId === c.id;
                      return (
                        <Pressable
                          key={c.id}
                          onPress={() => setRascunho((r) => ({ ...r, cartaoId: c.id! }))}
                          style={[
                            estilos.chip,
                            {
                              borderColor: paleta.borda,
                              backgroundColor: ativa
                                ? paleta.primaria
                                : paleta.superficieSecundaria,
                            },
                          ]}
                        >
                          <Text
                            style={{
                              color: ativa ? '#FFFFFF' : paleta.texto,
                              fontSize: 12,
                              fontWeight: '600',
                            }}
                          >
                            {c.nome}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>
                </View>
              ) : null}

              <View style={estilos.modalAcoes}>
                <Pressable onPress={limparFiltros} style={estilos.btnSec}>
                  <Text style={{ color: paleta.textoSuave, fontWeight: '600' }}>
                    Limpar
                  </Text>
                </Pressable>
                <Pressable
                  onPress={aplicarFiltros}
                  style={[estilos.btnPrim, { backgroundColor: paleta.primaria }]}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Aplicar</Text>
                </Pressable>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  lista: { padding: 14, gap: 14, paddingBottom: 32 },
  baseRow: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 4 },
  baseTexto: { flex: 1, fontSize: 13 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  totaisRow: { flexDirection: 'row', padding: 14 },
  totalCol: { flex: 1, alignItems: 'center' },
  totalLabel: { fontSize: 11 },
  totalValor: { fontSize: 13, fontWeight: '700', marginTop: 2 },
  vazio: { textAlign: 'center', paddingVertical: 32, fontSize: 14 },
  catLinha: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  catNome: { fontSize: 14, fontWeight: '600', marginBottom: 4 },
  barraFundo: { height: 6, borderRadius: 3, overflow: 'hidden' },
  barraFill: { height: 6, borderRadius: 3 },
  catValor: { fontSize: 13, fontWeight: '700' },
  catPct: { fontSize: 11, marginTop: 2 },
  detalhes: { padding: 12, gap: 10 },
  subHeader: { flexDirection: 'row', justifyContent: 'space-between' },
  subNome: { fontSize: 13, fontWeight: '700' },
  subValor: { fontSize: 13, fontWeight: '700' },
  lancSubRow: { flexDirection: 'row', justifyContent: 'space-between', paddingLeft: 8 },
  lancSubNome: { fontSize: 12, flex: 1, marginRight: 8 },
  lancSubValor: { fontSize: 12 },
  secaoTitulo: { fontSize: 16, fontWeight: '700', marginTop: 4 },
  barrasWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 10,
    minHeight: 140,
    paddingTop: 10,
  },
  barraCol: { alignItems: 'center', width: 32 },
  barraTrack: { height: 112, justifyContent: 'flex-end' },
  barraColFill: { width: 16, borderRadius: 6 },
  barraLabel: { fontSize: 10, marginTop: 6 },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
  },
  modalTitulo: { fontSize: 17, fontWeight: '700' },
  filtroLabel: { fontSize: 12, fontWeight: '700' },
  chipsWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
  },
  modalAcoes: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 6 },
  btnSec: { paddingHorizontal: 14, paddingVertical: 10 },
  btnPrim: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
});
