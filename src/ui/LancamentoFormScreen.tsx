import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { RegraNegocioError } from '../model/repositorio';
import { Lancamento, TipoLancamento, criarDataLocal } from '../model/types';
import { useLancamentoFormViewModel } from '../viewmodel/useLancamentoFormViewModel';
import { BotaoSegmentado, CabecalhoTela, IconeCategoria } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import {
  aplicarMascaraMoeda,
  centavosDe,
  formatarData,
  perguntarEscopoAlerta,
  textoMoedaDe,
} from './util';

export function LancamentoFormScreen({
  existente,
  tipoInicial,
}: {
  existente?: Lancamento;
  tipoInicial?: TipoLancamento;
}) {
  const vm = useLancamentoFormViewModel({ existente, tipoInicial });
  const { paleta } = useTema();
  const nav = useNavegacao();

  const [descricao, setDescricao] = useState(existente?.descricao ?? '');
  const [valorTexto, setValorTexto] = useState(textoMoedaDe(existente?.valor ?? 0));
  const [dataTexto, setDataTexto] = useState(formatarData(vm.data));
  const [mostrarDatePicker, setMostrarDatePicker] = useState(false);
  const [observacao, setObservacao] = useState(existente?.observacao ?? '');
  const [parcelasTexto, setParcelasTexto] = useState('');
  const [modalOrigem, setModalOrigem] = useState(false);
  const [modalCategoria, setModalCategoria] = useState(false);

  const fonteSelecionada = vm.fontesOrigem.find((f) => f.chave === vm.origem) ?? null;
  const categoriaSelecionada =
    vm.categoriasDoTipo.find((c) => c.id === vm.categoriaId) ?? null;

  const atualizarData = (texto: string) => {
    setDataTexto(texto);
    const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto.trim());
    if (m) {
      const d = Number.parseInt(m[1], 10);
      const mes = Number.parseInt(m[2], 10);
      const ano = Number.parseInt(m[3], 10);
      if (mes >= 1 && mes <= 12 && d >= 1 && d <= 31) {
        vm.definirData(criarDataLocal(ano, mes, d));
      }
    }
  };

  const salvar = async (criarOutra = false) => {
    if (descricao.trim().length === 0) {
      Alert.alert('Atenção', 'Informe a descrição.');
      return;
    }
    const valorCentavos = centavosDe(valorTexto);
    if (valorCentavos <= 0) {
      Alert.alert('Atenção', 'Informe um valor maior que zero.');
      return;
    }
    if (!fonteSelecionada) {
      Alert.alert('Atenção', 'Selecione uma conta ou cartão.');
      return;
    }
    let parcelasNum: number | null = null;
    if (!vm.edicao && !vm.fixa && vm.parcelado) {
      parcelasNum = Number.parseInt(parcelasTexto, 10);
      if (Number.isNaN(parcelasNum) || parcelasNum < 2 || parcelasNum > 120) {
        Alert.alert('Atenção', 'Informe entre 2 e 120 parcelas.');
        return;
      }
    }

    let proximos = false;
    if (await vm.precisaPerguntarEscopo()) {
      const escolha = await perguntarEscopoAlerta('Atualizar');
      if (escolha == null) return;
      proximos = escolha;
    }

    try {
      await vm.salvar({
        descricao,
        valorCentavos,
        observacao,
        parcelas: parcelasNum,
        proximos,
        criarOutra,
      });
      if (criarOutra) {
        setDescricao('');
        setValorTexto(textoMoedaDe(0));
        setObservacao('');
        Alert.alert('Salvo', 'Lançamento salvo.');
      } else {
        nav.voltar();
      }
    } catch (e) {
      const msg = e instanceof RegraNegocioError ? e.mensagem : String(e);
      Alert.alert('Erro', msg);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: paleta.fundo }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <CabecalhoTela titulo={vm.titulo} aoVoltar={nav.voltar} />

      {!vm.pronto ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={paleta.primaria} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={estilos.form} keyboardShouldPersistTaps="handled">
          {!vm.edicao ? (
            <BotaoSegmentado
              opcoes={[
                { valor: TipoLancamento.Despesa, rotulo: 'Despesa' },
                { valor: TipoLancamento.Receita, rotulo: 'Receita' },
              ]}
              selecionado={vm.tipo}
              aoSelecionar={vm.definirTipo}
            />
          ) : null}

          <View style={estilos.campo}>
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>Descrição</Text>
            <TextInput
              value={descricao}
              onChangeText={setDescricao}
              placeholder="Ex.: Mercado"
              placeholderTextColor={paleta.textoSuave}
              style={[
                estilos.input,
                {
                  backgroundColor: paleta.superficie,
                  borderColor: paleta.borda,
                  color: paleta.texto,
                },
              ]}
            />
            {existente?.parcela != null ? (
              <Text style={[estilos.helper, { color: paleta.textoSuave }]}>
                Parcela {existente.parcela} de {existente.parcelas}
              </Text>
            ) : null}
          </View>

          <View style={estilos.campo}>
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>Valor (R$)</Text>
            <TextInput
              value={valorTexto}
              onChangeText={(t) => setValorTexto(aplicarMascaraMoeda(t))}
              keyboardType="numeric"
              style={[
                estilos.input,
                {
                  backgroundColor: paleta.superficie,
                  borderColor: paleta.borda,
                  color: paleta.texto,
                },
              ]}
            />
          </View>

          <View style={estilos.campo}>
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>Data</Text>
            {Platform.OS === 'web' ? (
              <TextInput
                value={dataTexto}
                onChangeText={atualizarData}
                placeholder="dd/mm/aaaa"
                placeholderTextColor={paleta.textoSuave}
                style={[
                  estilos.input,
                  {
                    backgroundColor: paleta.superficie,
                    borderColor: paleta.borda,
                    color: paleta.texto,
                  },
                ]}
              />
            ) : (
              <>
                <Pressable
                  onPress={() => setMostrarDatePicker(true)}
                  style={[
                    estilos.seletor,
                    { backgroundColor: paleta.superficie, borderColor: paleta.borda },
                  ]}
                >
                  <MaterialIcons
                    name="calendar-today"
                    size={18}
                    color={paleta.textoSuave}
                  />
                  <Text style={[estilos.seletorTexto, { color: paleta.texto }]}>
                    {formatarData(vm.data)}
                  </Text>
                </Pressable>
                {mostrarDatePicker ? (
                  <DateTimePicker
                    value={vm.data}
                    mode="date"
                    display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                    onChange={(_ev, escolhida) => {
                      setMostrarDatePicker(Platform.OS === 'ios');
                      if (escolhida) {
                        const limpa = criarDataLocal(
                          escolhida.getFullYear(),
                          escolhida.getMonth() + 1,
                          escolhida.getDate(),
                        );
                        vm.definirData(limpa);
                        setDataTexto(formatarData(limpa));
                      }
                    }}
                  />
                ) : null}
              </>
            )}
          </View>

          <View style={estilos.campo}>
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>
              {vm.tipo === TipoLancamento.Despesa ? 'Pago com' : 'Conta'}
            </Text>
            <Pressable
              onPress={() => setModalOrigem(true)}
              style={[
                estilos.seletor,
                { backgroundColor: paleta.superficie, borderColor: paleta.borda },
              ]}
            >
              <MaterialIcons
                name={
                  fonteSelecionada?.ehCartao ? 'credit-card' : 'account-balance-wallet'
                }
                size={20}
                color={paleta.textoSuave}
              />
              <Text style={[estilos.seletorTexto, { color: paleta.texto }]}>
                {fonteSelecionada?.nome ?? 'Selecione...'}
              </Text>
              <MaterialIcons name="expand-more" size={22} color={paleta.textoSuave} />
            </Pressable>
            {vm.textoMesCartao ? (
              <Text style={[estilos.helper, { color: paleta.textoSuave }]}>
                {vm.textoMesCartao}
              </Text>
            ) : null}
          </View>

          <View style={estilos.campo}>
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>Categoria</Text>
            <Pressable
              onPress={() => setModalCategoria(true)}
              style={[
                estilos.seletor,
                { backgroundColor: paleta.superficie, borderColor: paleta.borda },
              ]}
            >
              {categoriaSelecionada ? (
                <IconeCategoria
                  icone={categoriaSelecionada.icone}
                  cor={categoriaSelecionada.cor}
                  tamanho={24}
                />
              ) : null}
              <Text style={[estilos.seletorTexto, { color: paleta.texto }]}>
                {categoriaSelecionada?.nome ?? 'Sem categoria'}
              </Text>
              <MaterialIcons name="expand-more" size={22} color={paleta.textoSuave} />
            </Pressable>
          </View>

          <View style={estilos.campo}>
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>Observação</Text>
            <TextInput
              value={observacao}
              onChangeText={setObservacao}
              multiline
              numberOfLines={2}
              style={[
                estilos.input,
                {
                  backgroundColor: paleta.superficie,
                  borderColor: paleta.borda,
                  color: paleta.texto,
                  minHeight: 68,
                  textAlignVertical: 'top',
                },
              ]}
            />
          </View>

          <View style={estilos.switchRow}>
            <Text style={[estilos.switchLabel, { color: paleta.texto }]}>
              {vm.tipo === TipoLancamento.Receita ? 'Recebido' : 'Pago'}
            </Text>
            <Switch value={vm.confirmado} onValueChange={vm.definirConfirmado} />
          </View>

          <View style={estilos.switchRow}>
            <View style={{ flex: 1 }}>
              <Text style={[estilos.switchLabel, { color: paleta.texto }]}>
                Despesa/receita fixa
              </Text>
              <Text style={[estilos.helper, { color: paleta.textoSuave }]}>
                Repete todo mês
              </Text>
            </View>
            <Switch value={vm.fixa} onValueChange={vm.definirFixa} />
          </View>

          {!vm.edicao && !vm.fixa ? (
            <>
              <View style={estilos.switchRow}>
                <Text style={[estilos.switchLabel, { color: paleta.texto }]}>Parcelado</Text>
                <Switch value={vm.parcelado} onValueChange={vm.definirParcelado} />
              </View>
              {vm.parcelado ? (
                <View style={estilos.campo}>
                  <Text style={[estilos.label, { color: paleta.textoSuave }]}>
                    Número de parcelas (2 a 120)
                  </Text>
                  <TextInput
                    value={parcelasTexto}
                    onChangeText={(t) => setParcelasTexto(t.replace(/\D/g, ''))}
                    keyboardType="numeric"
                    style={[
                      estilos.input,
                      {
                        backgroundColor: paleta.superficie,
                        borderColor: paleta.borda,
                        color: paleta.texto,
                      },
                    ]}
                  />
                </View>
              ) : null}
            </>
          ) : null}

          <Pressable
            disabled={vm.salvando}
            onPress={() => void salvar(false)}
            style={[
              estilos.botaoPrimario,
              { backgroundColor: paleta.primaria, opacity: vm.salvando ? 0.6 : 1 },
            ]}
          >
            <Text style={estilos.botaoPrimarioTexto}>Salvar</Text>
          </Pressable>

          {!vm.edicao ? (
            <Pressable
              disabled={vm.salvando}
              onPress={() => void salvar(true)}
              style={[
                estilos.botaoSecundario,
                { borderColor: paleta.primaria, opacity: vm.salvando ? 0.6 : 1 },
              ]}
            >
              <Text style={[estilos.botaoSecundarioTexto, { color: paleta.primaria }]}>
                Salvar e criar outra
              </Text>
            </Pressable>
          ) : null}
        </ScrollView>
      )}

      {/* Modal Origem */}
      <Modal visible={modalOrigem} transparent animationType="slide">
        <Pressable style={estilos.modalFundo} onPress={() => setModalOrigem(false)}>
          <View style={[estilos.modalSheet, { backgroundColor: paleta.superficie }]}>
            <Text style={[estilos.modalTitulo, { color: paleta.texto }]}>
              {vm.tipo === TipoLancamento.Despesa ? 'Pago com' : 'Conta'}
            </Text>
            <ScrollView>
              {vm.fontesOrigem.map((f) => (
                <Pressable
                  key={f.chave}
                  onPress={() => {
                    vm.definirOrigem(f.chave);
                    setModalOrigem(false);
                  }}
                  style={estilos.modalItem}
                >
                  <MaterialIcons
                    name={f.ehCartao ? 'credit-card' : 'account-balance-wallet'}
                    size={20}
                    color={paleta.textoSuave}
                  />
                  <Text style={[estilos.modalItemTexto, { color: paleta.texto }]}>
                    {f.nome}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>

      {/* Modal Categoria com ícones */}
      <Modal visible={modalCategoria} transparent animationType="slide">
        <Pressable style={estilos.modalFundo} onPress={() => setModalCategoria(false)}>
          <View style={[estilos.modalSheet, { backgroundColor: paleta.superficie }]}>
            <Text style={[estilos.modalTitulo, { color: paleta.texto }]}>Categoria</Text>
            <ScrollView>
              <Pressable
                onPress={() => {
                  vm.definirCategoria(null);
                  setModalCategoria(false);
                }}
                style={estilos.modalItem}
              >
                <Text style={[estilos.modalItemTexto, { color: paleta.textoSuave }]}>
                  Sem categoria
                </Text>
              </Pressable>
              {vm.categoriasDoTipo.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => {
                    vm.definirCategoria(c.id!);
                    setModalCategoria(false);
                  }}
                  style={[
                    estilos.modalItem,
                    c.paiId != null && { paddingLeft: 28 },
                  ]}
                >
                  <IconeCategoria icone={c.icone} cor={c.cor} tamanho={26} />
                  <Text style={[estilos.modalItemTexto, { color: paleta.texto }]}>
                    {c.nome}
                  </Text>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        </Pressable>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  form: { padding: 16, gap: 14, paddingBottom: 40 },
  campo: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  seletor: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  seletorTexto: { flex: 1, fontSize: 15 },
  helper: { fontSize: 12 },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  switchLabel: { fontSize: 15, fontWeight: '600' },
  botaoPrimario: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  botaoPrimarioTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
  botaoSecundario: {
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
  },
  botaoSecundarioTexto: { fontSize: 15, fontWeight: '700' },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    maxHeight: '65%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  modalTitulo: { fontSize: 17, fontWeight: '700', marginBottom: 12 },
  modalItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  modalItemTexto: { fontSize: 15, fontWeight: '500' },
});
