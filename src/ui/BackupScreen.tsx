import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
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

import { RegraNegocioError } from '../model/repositorio';
import { useBackupViewModel } from '../viewmodel/useBackupViewModel';
import { CabecalhoTela } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { confirmarAlerta } from './util';

export function BackupScreen() {
  const vm = useBackupViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();

  const exportarECompartilhar = async () => {
    try {
      const json = await vm.exportarJson();
      const arquivo = new File(Paths.cache, vm.gerarNomeArquivo());
      arquivo.write(json);
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(arquivo.uri, {
          mimeType: 'application/json',
          dialogTitle: 'Exportar backup Contas Simples',
        });
      } else {
        Alert.alert('Backup gerado', `Arquivo salvo em: ${arquivo.uri}`);
      }
    } catch (e) {
      const msg = e instanceof RegraNegocioError ? e.mensagem : String(e);
      Alert.alert('Erro', msg);
    }
  };

  const restaurar = async () => {
    try {
      const escolhido = await DocumentPicker.getDocumentAsync({
        type: 'application/json',
        copyToCacheDirectory: true,
      });
      if (escolhido.canceled || !escolhido.assets?.[0]) return;

      const ok = await confirmarAlerta(
        'Restaurar backup',
        'Isso substituirá todos os dados atuais pelos do arquivo. Continuar?',
        'Restaurar',
      );
      if (!ok) return;

      const conteudo = await new File(escolhido.assets[0].uri).text();
      await vm.restaurarJson(conteudo);
      Alert.alert('Sucesso', 'Backup restaurado com sucesso.');
    } catch (e) {
      const msg = e instanceof RegraNegocioError ? e.mensagem : String(e);
      Alert.alert('Erro', msg);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <CabecalhoTela titulo="Backup e restauração" aoVoltar={nav.voltar} />

      <ScrollView contentContainerStyle={estilos.lista}>
        {vm.ocupado ? (
          <ActivityIndicator color={paleta.primaria} style={{ marginVertical: 8 }} />
        ) : null}

        <View
          style={[
            estilos.card,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
        >
          <Text style={[estilos.titulo, { color: paleta.texto }]}>Gerar backup</Text>
          <Text style={[estilos.desc, { color: paleta.textoSuave }]}>
            Exporta lançamentos, contas, cartões e categorias em um arquivo JSON
            versão 1 (compatível com o app Flutter e o sistema web).
          </Text>
          <Pressable
            disabled={vm.ocupado}
            onPress={() => void exportarECompartilhar()}
            style={[
              estilos.botaoPrimario,
              { backgroundColor: paleta.primaria, opacity: vm.ocupado ? 0.6 : 1 },
            ]}
          >
            <Text style={estilos.botaoPrimarioTexto}>Exportar / Compartilhar JSON</Text>
          </Pressable>
        </View>

        <View
          style={[
            estilos.card,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
        >
          <Text style={[estilos.titulo, { color: paleta.texto }]}>Restaurar backup</Text>
          <Text style={[estilos.desc, { color: paleta.textoSuave }]}>
            Substitui todos os dados atuais pelos do arquivo escolhido. Aceita
            backups gerados por este app, pelo app Flutter ou pelo sistema web.
          </Text>
          <Pressable
            disabled={vm.ocupado}
            onPress={() => void restaurar()}
            style={[
              estilos.botaoSecundario,
              { borderColor: paleta.primaria, opacity: vm.ocupado ? 0.6 : 1 },
            ]}
          >
            <Text style={[estilos.botaoSecundarioTexto, { color: paleta.primaria }]}>
              Escolher arquivo JSON
            </Text>
          </Pressable>
        </View>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { padding: 16, gap: 14 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 10,
  },
  titulo: { fontSize: 16, fontWeight: '700' },
  desc: { fontSize: 13, lineHeight: 19 },
  botaoPrimario: {
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 4,
  },
  botaoPrimarioTexto: { color: '#FFFFFF', fontSize: 14, fontWeight: '700' },
  botaoSecundario: {
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    alignItems: 'center',
    marginTop: 4,
  },
  botaoSecundarioTexto: { fontSize: 14, fontWeight: '700' },
});
