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
import { Categoria, TipoCategoria } from '../model/types';
import { useCategoriasViewModel } from '../viewmodel/useCategoriasViewModel';
import {
  BotaoSegmentado,
  CabecalhoTela,
  IconeCategoria,
  MenuAcoesModal,
  OpcaoMenuAcao,
  SeletorCor,
  SeletorIcone,
} from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { confirmarAlerta } from './util';

export function CategoriasScreen() {
  const vm = useCategoriasViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();

  const [editando, setEditando] = useState<Categoria | null>(null);
  const [paiAlvo, setPaiAlvo] = useState<Categoria | null>(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [menuCat, setMenuCat] = useState<{
    categoria: Categoria;
    podeSub: boolean;
  } | null>(null);
  const [nome, setNome] = useState('');
  const [cor, setCor] = useState('#6366f1');
  const [icone, setIcone] = useState('bi-tag');

  const abrirModal = (opts: { categoria?: Categoria; pai?: Categoria } = {}) => {
    setEditando(opts.categoria ?? null);
    setPaiAlvo(opts.pai ?? null);
    setNome(opts.categoria?.nome ?? '');
    setCor(opts.categoria?.cor ?? opts.pai?.cor ?? '#6366f1');
    setIcone(opts.categoria?.icone ?? opts.pai?.icone ?? 'bi-tag');
    setModalAberto(true);
  };

  const salvar = async () => {
    if (nome.trim().length === 0) {
      Alert.alert('Atenção', 'Informe o nome da categoria.');
      return;
    }
    await vm.salvar({
      id: editando?.id,
      nome: nome.trim(),
      tipo: vm.tipo,
      icone,
      cor,
      paiId: editando?.paiId ?? paiAlvo?.id ?? null,
      arquivada: editando?.arquivada ?? false,
      ehPadrao: editando?.ehPadrao ?? false,
    });
    setModalAberto(false);
  };

  const executar = async (acao: () => Promise<void>) => {
    try {
      await acao();
    } catch (e) {
      Alert.alert('Erro', e instanceof RegraNegocioError ? e.mensagem : String(e));
    }
  };

  const opcoesMenu = (c: Categoria, podeSub = false): OpcaoMenuAcao[] => {
    const lista: OpcaoMenuAcao[] = [
      { rotulo: 'Editar', icone: 'edit', aoTocar: () => abrirModal({ categoria: c }) },
    ];
    if (podeSub) {
      lista.push({
        rotulo: 'Nova subcategoria',
        icone: 'subdirectory-arrow-right',
        aoTocar: () => abrirModal({ pai: c }),
      });
    }
    lista.push({
      rotulo: c.arquivada ? 'Reativar' : 'Arquivar',
      icone: c.arquivada ? 'unarchive' : 'archive',
      aoTocar: () =>
        executar(() => (c.arquivada ? vm.reativar(c.id!) : vm.arquivar(c.id!))),
    });
    if (c.id != null && vm.excluiveis.has(c.id)) {
      lista.push({
        rotulo: 'Excluir',
        icone: 'delete-outline',
        destrutiva: true,
        aoTocar: async () => {
          if (!(await confirmarAlerta('Excluir categoria', `Excluir "${c.nome}"?`, 'Excluir'))) {
            return;
          }
          await executar(() => vm.excluir(c.id!));
        },
      });
    }
    return lista;
  };

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <CabecalhoTela titulo="Categorias" aoVoltar={nav.voltar} />

      <ScrollView contentContainerStyle={estilos.lista}>
        <BotaoSegmentado
          opcoes={[
            { valor: TipoCategoria.Despesa, rotulo: 'Despesas' },
            { valor: TipoCategoria.Receita, rotulo: 'Receitas' },
          ]}
          selecionado={vm.tipo}
          aoSelecionar={vm.definirTipo}
        />

        <View
          style={[
            estilos.card,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
        >
          {vm.pais.map((pai, idx) => (
            <View key={pai.id ?? idx}>
              <Pressable
                onPress={() => abrirModal({ categoria: pai })}
                style={[
                  estilos.linha,
                  idx > 0 && {
                    borderTopWidth: StyleSheet.hairlineWidth,
                    borderTopColor: paleta.borda,
                  },
                ]}
              >
                <IconeCategoria icone={pai.icone} cor={pai.cor} tamanho={38} />
                <Text style={[estilos.nome, { color: paleta.texto, flex: 1 }]}>
                  {pai.nome}
                </Text>
                <Pressable
                  onPress={() => setMenuCat({ categoria: pai, podeSub: true })}
                  hitSlop={8}
                >
                  <MaterialIcons name="more-vert" size={22} color={paleta.textoSuave} />
                </Pressable>
              </Pressable>

              {(pai.subcategorias ?? []).map((sub) => (
                <Pressable
                  key={sub.id}
                  onPress={() => abrirModal({ categoria: sub })}
                  style={[
                    estilos.linha,
                    estilos.subLinha,
                    {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: paleta.borda,
                    },
                  ]}
                >
                  <IconeCategoria icone={sub.icone} cor={sub.cor} tamanho={30} />
                  <Text style={[estilos.nome, { color: paleta.texto, flex: 1 }]}>
                    {sub.nome}
                  </Text>
                  <Pressable
                    onPress={() => setMenuCat({ categoria: sub, podeSub: false })}
                    hitSlop={8}
                  >
                    <MaterialIcons name="more-vert" size={20} color={paleta.textoSuave} />
                  </Pressable>
                </Pressable>
              ))}
            </View>
          ))}
        </View>

        {vm.arquivadas.length > 0 ? (
          <>
            <Text style={[estilos.secao, { color: paleta.textoSuave }]}>Arquivadas</Text>
            <View
              style={[
                estilos.card,
                { backgroundColor: paleta.superficie, borderColor: paleta.borda },
              ]}
            >
              {vm.arquivadas.map((c, idx) => (
                <Pressable
                  key={c.id ?? idx}
                  onPress={() => setMenuCat({ categoria: c, podeSub: false })}
                  style={[
                    estilos.linha,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: paleta.borda,
                    },
                  ]}
                >
                  <IconeCategoria icone={c.icone} cor={c.cor} tamanho={36} />
                  <Text style={[estilos.nome, { color: paleta.textoSuave, flex: 1 }]}>
                    {c.nome}
                  </Text>
                  <MaterialIcons name="more-vert" size={20} color={paleta.textoSuave} />
                </Pressable>
              ))}
            </View>
          </>
        ) : null}
      </ScrollView>

      <Pressable
        style={[estilos.fab, { backgroundColor: paleta.primaria }]}
        onPress={() => abrirModal()}
      >
        <MaterialIcons name="add" size={26} color="#FFFFFF" />
      </Pressable>

      <Modal visible={modalAberto} transparent animationType="slide">
        <Pressable style={estilos.modalFundo} onPress={() => setModalAberto(false)}>
          <Pressable
            style={[estilos.modalCard, { backgroundColor: paleta.superficie }]}
            onPress={() => {}}
          >
            <ScrollView contentContainerStyle={{ gap: 12 }}>
              <Text style={[estilos.modalTitulo, { color: paleta.texto }]}>
                {editando
                  ? 'Editar categoria'
                  : paiAlvo
                    ? `Nova subcategoria de ${paiAlvo.nome}`
                    : 'Nova categoria'}
              </Text>
              <TextInput
                value={nome}
                onChangeText={setNome}
                placeholder="Nome"
                placeholderTextColor={paleta.textoSuave}
                style={[estilos.input, { borderColor: paleta.borda, color: paleta.texto }]}
              />
              <SeletorCor selecionada={cor} aoEscolher={setCor} />
              <SeletorIcone selecionado={icone} cor={cor} aoEscolher={setIcone} />
              <View style={estilos.modalAcoes}>
                <Pressable onPress={() => setModalAberto(false)} style={estilos.btnText}>
                  <Text style={{ color: paleta.textoSuave, fontWeight: '600' }}>
                    Cancelar
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => void salvar()}
                  style={[estilos.btnPrimary, { backgroundColor: paleta.primaria }]}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700' }}>Salvar</Text>
                </Pressable>
              </View>
            </ScrollView>
          </Pressable>
        </Pressable>
      </Modal>

      <MenuAcoesModal
        visivel={menuCat != null}
        titulo={menuCat?.categoria.nome ?? ''}
        opcoes={menuCat ? opcoesMenu(menuCat.categoria, menuCat.podeSub) : []}
        aoFechar={() => setMenuCat(null)}
      />
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { padding: 16, gap: 14, paddingBottom: 88 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  linha: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12 },
  subLinha: { paddingLeft: 34 },
  nome: { fontSize: 15, fontWeight: '600' },
  secao: { fontSize: 13, fontWeight: '700', marginLeft: 4 },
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
    justifyContent: 'flex-end',
  },
  modalCard: {
    maxHeight: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 18,
  },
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
