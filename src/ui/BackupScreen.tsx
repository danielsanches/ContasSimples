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

import { BackupAutomatico } from '../model/backupAutomatico';
import {
  backupAutomaticoDisponivel,
  escolherPastaSafExpo,
} from '../model/destinoSafExpo';
import { RegraNegocioError } from '../model/repositorio';
import { useBackupViewModel } from '../viewmodel/useBackupViewModel';
import { CabecalhoTela } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import { confirmarAlerta, formatarData } from './util';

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

  const escolherPasta = async () => {
    try {
      const pasta = await escolherPastaSafExpo();
      if (!pasta) return;
      await vm.ativarAutomatico(pasta.uri, pasta.nome);
      Alert.alert('Sucesso', 'Backup automático ligado.');
    } catch (e) {
      Alert.alert('Erro', String(e));
    }
  };

  const backupAgora = async () => {
    try {
      await vm.executarAutomaticoAgora();
      Alert.alert('Sucesso', 'Backup salvo na pasta.');
    } catch (e) {
      Alert.alert('Erro', String(e));
    }
  };

  const auto = vm.auto;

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

        {backupAutomaticoDisponivel && vm.automaticoDisponivel && auto ? (
          <View
            style={[
              estilos.card,
              { backgroundColor: paleta.superficie, borderColor: paleta.borda },
            ]}
          >
            <Text style={[estilos.titulo, { color: paleta.texto }]}>
              Backup automático semanal
            </Text>
            <Text style={[estilos.desc, { color: paleta.textoSuave }]}>
              {auto.ativo
                ? `Pasta: ${auto.nomePasta ?? ''}\n${
                    auto.ultimo
                      ? `Último backup: ${formatarData(auto.ultimo)} às ${String(
                          auto.ultimo.getHours(),
                        ).padStart(2, '0')}:${String(auto.ultimo.getMinutes()).padStart(
                          2,
                          '0',
                        )}.`
                      : 'Ainda não houve backup.'
                  }\nGuarda os ${BackupAutomatico.MANTER} backups mais recentes e executa automaticamente ao abrir o app quando vencido.`
                : 'Escolha uma pasta (por exemplo, sincronizada pelo Google Drive ou OneDrive) para gravar backups semanais automaticamente.'}
            </Text>

            {auto.atrasado ? (
              <Text style={[estilos.alerta, { color: paleta.corDespesa }]}>
                Backup atrasado. Use "Fazer backup agora" para atualizar.
              </Text>
            ) : null}
            {auto.erro ? (
              <Text style={[estilos.alerta, { color: paleta.corDespesa }]}>
                Último erro: {auto.erro}
              </Text>
            ) : null}

            <Pressable
              disabled={vm.ocupado}
              onPress={() => void escolherPasta()}
              style={[
                estilos.botaoPrimario,
                { backgroundColor: paleta.primaria, opacity: vm.ocupado ? 0.6 : 1 },
              ]}
            >
              <Text style={estilos.botaoPrimarioTexto}>
                {auto.ativo ? 'Trocar pasta' : 'Escolher pasta'}
              </Text>
            </Pressable>

            {auto.ativo ? (
              <View style={estilos.acoesAuto}>
                <Pressable
                  disabled={vm.ocupado}
                  onPress={() => void backupAgora()}
                  style={[
                    estilos.botaoSecundario,
                    { flex: 1, borderColor: paleta.primaria },
                  ]}
                >
                  <Text
                    style={[estilos.botaoSecundarioTexto, { color: paleta.primaria }]}
                  >
                    Fazer backup agora
                  </Text>
                </Pressable>
                <Pressable
                  disabled={vm.ocupado}
                  onPress={() => void vm.desativarAutomatico()}
                  style={[estilos.botaoTexto]}
                >
                  <Text style={{ color: paleta.corPerigo, fontWeight: '700' }}>
                    Desligar
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>
        ) : null}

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
  lista: { padding: 16, gap: 14, paddingBottom: 32 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    padding: 16,
    gap: 10,
  },
  titulo: { fontSize: 16, fontWeight: '700' },
  desc: { fontSize: 13, lineHeight: 19 },
  alerta: { fontSize: 12, fontWeight: '600' },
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
  acoesAuto: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  botaoTexto: { paddingHorizontal: 12, paddingVertical: 10 },
});
