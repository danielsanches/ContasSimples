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
import { Conta } from '../model/types';
import { useContasViewModel } from '../viewmodel/useContasViewModel';
import { CabecalhoTela, MenuAcoesModal, OpcaoMenuAcao } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import {
  aplicarMascaraMoeda,
  centavosDe,
  confirmarAlerta,
  formatarMoeda,
  textoMoedaDe,
} from './util';

export function ContasScreen() {
  const vm = useContasViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();

  const [editando, setEditando] = useState<Conta | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [menuConta, setMenuConta] = useState<Conta | null>(null);
  const [nome, setNome] = useState('');
  const [saldoTexto, setSaldoTexto] = useState('0,00');

  const abrirModal = (conta?: Conta) => {
    setEditando(conta ?? null);
    setNome(conta?.nome ?? '');
    setSaldoTexto(textoMoedaDe(conta?.saldoInicial ?? 0));
    setModalAberto(true);
  };

  const salvar = async () => {
    if (nome.trim().length === 0) {
      Alert.alert('Atenção', 'Informe o nome da conta.');
      return;
    }
    await vm.salvar({
      id: editando?.id,
      nome: nome.trim(),
      saldoInicial: centavosDe(saldoTexto),
      arquivada: editando?.arquivada ?? false,
    });
    setModalAberto(false);
  };

  const opcoesMenu = (c: Conta): OpcaoMenuAcao[] => {
    const lista: OpcaoMenuAcao[] = [
      { rotulo: 'Editar', icone: 'edit', aoTocar: () => abrirModal(c) },
      {
        rotulo: c.arquivada ? 'Reativar' : 'Arquivar',
        icone: c.arquivada ? 'unarchive' : 'archive',
        aoTocar: () => vm.alternarArquivada(c),
      },
    ];
    if (c.id != null && vm.excluiveis.has(c.id)) {
      lista.push({
        rotulo: 'Excluir',
        icone: 'delete-outline',
        destrutiva: true,
        aoTocar: async () => {
          if (!(await confirmarAlerta('Excluir conta', `Excluir "${c.nome}"?`, 'Excluir'))) {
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
      <CabecalhoTela titulo="Contas" aoVoltar={nav.voltar} />

      <ScrollView contentContainerStyle={estilos.lista}>
        <View
          style={[
            estilos.card,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
        >
          {vm.contas.map((c, idx) => (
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
              <MaterialIcons
                name="account-balance-wallet"
                size={24}
                color={c.arquivada ? paleta.textoSuave : paleta.primaria}
              />
              <View style={{ flex: 1 }}>
                <Text
                  style={[
                    estilos.nome,
                    { color: c.arquivada ? paleta.textoSuave : paleta.texto },
                  ]}
                >
                  {c.nome}
                </Text>
                <Text style={[estilos.sub, { color: paleta.textoSuave }]}>
                  Saldo inicial {formatarMoeda(c.saldoInicial)}
                  {c.arquivada ? ' • Arquivada' : ''}
                </Text>
              </View>
              <Pressable onPress={() => setMenuConta(c)} hitSlop={8}>
                <MaterialIcons name="more-vert" size={22} color={paleta.textoSuave} />
              </Pressable>
            </Pressable>
          ))}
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
              {editando ? 'Editar conta' : 'Nova conta'}
            </Text>
            <TextInput
              value={nome}
              onChangeText={setNome}
              placeholder="Nome"
              placeholderTextColor={paleta.textoSuave}
              style={[
                estilos.input,
                { borderColor: paleta.borda, color: paleta.texto },
              ]}
            />
            <TextInput
              value={saldoTexto}
              onChangeText={(t) => setSaldoTexto(aplicarMascaraMoeda(t))}
              keyboardType="numeric"
              placeholder="Saldo inicial"
              placeholderTextColor={paleta.textoSuave}
              style={[
                estilos.input,
                { borderColor: paleta.borda, color: paleta.texto },
              ]}
            />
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
        visivel={menuConta != null}
        titulo={menuConta?.nome ?? ''}
        opcoes={menuConta ? opcoesMenu(menuConta) : []}
        aoFechar={() => setMenuConta(null)}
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
