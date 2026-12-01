import { MaterialIcons } from '@expo/vector-icons';
import React, { useState } from 'react';
import {
  Alert,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { RegraNegocioError } from '../model/repositorio';
import { Cartao, cartaoTemFatura } from '../model/types';
import { useCartoesViewModel } from '../viewmodel/useCartoesViewModel';
import {
  CabecalhoTela,
  IconeCategoria,
  MenuAcoesModal,
  OpcaoMenuAcao,
  SeletorCor,
} from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { confirmarAlerta } from './util';

export function CartoesScreen() {
  const vm = useCartoesViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();

  const [editando, setEditando] = useState<Cartao | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [menuCartao, setMenuCartao] = useState<Cartao | null>(null);
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState('#f97316');
  const [fecha, setFecha] = useState('');
  const [vence, setVence] = useState('');

  const abrirModal = (cartao?: Cartao) => {
    setEditando(cartao ?? null);
    setNome(cartao?.nome ?? '');
    setCor(cartao?.cor ?? '#f97316');
    setFecha(cartao?.diaFechamento?.toString() ?? '');
    setVence(cartao?.diaVencimento?.toString() ?? '');
    setModalAberto(true);
  };

  const salvar = async () => {
    if (nome.trim().length === 0) {
      Alert.alert('Atenção', 'Informe o nome do cartão.');
      return;
    }
    const fStr = fecha.trim();
    const vStr = vence.trim();
    if ((fStr.length > 0) !== (vStr.length > 0)) {
      Alert.alert('Atenção', 'Informe os dois dias (fechamento e vencimento) ou nenhum.');
      return;
    }
    const diaF = fStr.length > 0 ? Number.parseInt(fStr, 10) : null;
    const diaV = vStr.length > 0 ? Number.parseInt(vStr, 10) : null;
    if (
      (diaF != null && (diaF < 1 || diaF > 31)) ||
      (diaV != null && (diaV < 1 || diaV > 31))
    ) {
      Alert.alert('Atenção', 'Os dias devem estar entre 1 e 31.');
      return;
    }

    await vm.salvar({
      id: editando?.id,
      nome: nome.trim(),
      cor,
      arquivado: editando?.arquivado ?? false,
      diaFechamento: diaF,
      diaVencimento: diaV,
    });
    setModalAberto(false);
  };

  const opcoesMenu = (c: Cartao): OpcaoMenuAcao[] => {
    const lista: OpcaoMenuAcao[] = [
      { rotulo: 'Editar', icone: 'edit', aoTocar: () => abrirModal(c) },
      {
        rotulo: c.arquivado ? 'Reativar' : 'Arquivar',
        icone: c.arquivado ? 'unarchive' : 'archive',
        aoTocar: () => vm.alternarArquivado(c),
      },
    ];
    if (c.id != null && vm.excluiveis.has(c.id)) {
      lista.push({
        rotulo: 'Excluir',
        icone: 'delete-outline',
        destrutiva: true,
        aoTocar: async () => {
          if (!(await confirmarAlerta('Excluir cartão', `Excluir "${c.nome}"?`, 'Excluir'))) {
            return;
          }
          try {
            await vm.excluir(c);
          } catch (e) {
            Alert.alert('Erro', e instanceof RegraNegocioError ? e.mensagem : String(e));
          }
        },
      });
    }
    return lista;
  };

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <CabecalhoTela titulo="Cartões de crédito" aoVoltar={nav.voltar} />

      <ScrollView contentContainerStyle={estilos.lista}>
        <View
          style={[
            estilos.card,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
        >
          {vm.cartoes.length === 0 ? (
            <Text style={[estilos.vazio, { color: paleta.textoSuave }]}>
              Nenhum cartão cadastrado.
            </Text>
          ) : (
            vm.cartoes.map((c, idx) => (
              <Pressable
                key={c.id ?? idx}
                onPress={() => abrirModal(c)}
                style={[
                  estilos.linha,
                  idx > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: paleta.borda,
                  },
                ]}
              >
                <IconeCategoria icone="bi-credit-card" cor={c.cor} tamanho={38} />
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      estilos.nome,
                      { color: c.arquivado ? paleta.textoSuave : paleta.texto },
                    ]}
                  >
                    {c.nome}
                  </Text>
                  <Text style={[estilos.sub, { color: paleta.textoSuave }]}>
                    {[
                      cartaoTemFatura(c)
                        ? `Fecha dia ${c.diaFechamento} • vence dia ${c.diaVencimento}`
                        : null,
                      c.arquivado ? 'Arquivado' : null,
                    ]
                      .filter(Boolean)
                      .join(' • ') || 'Sem ciclo de fatura'}
                  </Text>
                </View>
                <Pressable onPress={() => setMenuCartao(c)} hitSlop={8}>
                  <MaterialIcons name="more-vert" size={22} color={paleta.textoSuave} />
                </Pressable>
              </Pressable>
            ))
          )}
        </View>
      </ScrollView>

      <Pressable
        style={[estilos.fab, { backgroundColor: paleta.primaria }]}
        onPress={() => abrirModal()}
      >
        <MaterialIcons name="add" size={26} color="#FFFFFF" />
      </Pressable>

      <Modal visible={modalAberto} transparent animationType="fade">
        <Pressable style={estilos.modalFundo} onPress={() => setModalAberto(false)}>
          <Pressable
            style={[estilos.modalCard, { backgroundColor: paleta.superficie }]}
            onPress={() => {}}
          >
            <Text style={[estilos.modalTitulo, { color: paleta.texto }]}>
              {editando ? 'Editar cartão' : 'Novo cartão'}
            </Text>
            <TextInput
              value={nome}
              onChangeText={setNome}
              placeholder="Nome"
              placeholderTextColor={paleta.textoSuave}
              style={[estilos.input, { borderColor: paleta.borda, color: paleta.texto }]}
            />
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TextInput
                value={fecha}
                onChangeText={(t) => setFecha(t.replace(/\D/g, ''))}
                keyboardType="numeric"
                placeholder="Fecha dia"
                placeholderTextColor={paleta.textoSuave}
                style={[
                  estilos.input,
                  { flex: 1, borderColor: paleta.borda, color: paleta.texto },
                ]}
              />
              <TextInput
                value={vence}
                onChangeText={(t) => setVence(t.replace(/\D/g, ''))}
                keyboardType="numeric"
                placeholder="Vence dia"
                placeholderTextColor={paleta.textoSuave}
                style={[
                  estilos.input,
                  { flex: 1, borderColor: paleta.borda, color: paleta.texto },
                ]}
              />
            </View>
            <SeletorCor selecionada={cor} aoEscolher={setCor} />
            <View style={estilos.modalAcoes}>
              <Pressable onPress={() => setModalAberto(false)} style={estilos.btnText}>
                <Text style={{ color: paleta.textoSuave, fontWeight: '600' }}>Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={() => void salvar()}
                style={[estilos.btnPrimary, { backgroundColor: paleta.primaria }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Salvar</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>

      <MenuAcoesModal
        visivel={menuCartao != null}
        titulo={menuCartao?.nome ?? ''}
        opcoes={menuCartao ? opcoesMenu(menuCartao) : []}
        aoFechar={() => setMenuCartao(null)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { padding: 16, paddingBottom: 88 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  vazio: { padding: 24, textAlign: 'center' },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  nome: { fontSize: 15, fontWeight: '600' },
  sub: { fontSize: 12, marginTop: 2 },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
  },
  modalFundo: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: { borderRadius: 18, padding: 18, gap: 12 },
  modalTitulo: { fontSize: 17, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
  },
  modalAcoes: { flexDirection: 'row', justifyContent: 'flex-end', gap: 10, marginTop: 4 },
  btnText: { paddingHorizontal: 14, paddingVertical: 10 },
  btnPrimary: { paddingHorizontal: 18, paddingVertical: 10, borderRadius: 10 },
});
