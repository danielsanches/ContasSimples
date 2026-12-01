import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { usePerfilViewModel } from '../viewmodel/usePerfilViewModel';
import { CabecalhoTela } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';

export function PerfilScreen() {
  const vm = usePerfilViewModel();
  const { paleta } = useTema();
  const nav = useNavegacao();

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (vm.usuario) {
      setNome(vm.usuario.nomeExibicao);
      setEmail(vm.usuario.email);
    }
  }, [vm.usuario]);

  const salvar = async () => {
    if (nome.trim().length === 0) {
      Alert.alert('Atenção', 'Informe seu nome.');
      return;
    }
    const emailLimpo = email.trim();
    if (
      emailLimpo.length > 0 &&
      !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(emailLimpo)
    ) {
      Alert.alert('Atenção', 'E-mail inválido.');
      return;
    }
    await vm.salvar({ nomeExibicao: nome.trim(), email: emailLimpo });
    Alert.alert('Salvo', 'Dados atualizados com sucesso.');
  };

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <CabecalhoTela titulo="Meu perfil" aoVoltar={nav.voltar} />

      {!vm.pronto ? (
        <View style={estilos.centro}>
          <ActivityIndicator size="large" color={paleta.primaria} />
        </View>
      ) : (
        <ScrollView contentContainerStyle={estilos.form}>
          <View style={estilos.campo}>
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>
              Nome de exibição
            </Text>
            <TextInput
              value={nome}
              onChangeText={setNome}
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
            <Text style={[estilos.label, { color: paleta.textoSuave }]}>E-mail</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              keyboardType="email-address"
              autoCapitalize="none"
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

          <Pressable
            onPress={() => void salvar()}
            style={[estilos.botao, { backgroundColor: paleta.primaria }]}
          >
            <Text style={estilos.botaoTexto}>Salvar</Text>
          </Pressable>
        </ScrollView>
      )}
    </View>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  form: { padding: 16, gap: 16 },
  campo: { gap: 6 },
  label: { fontSize: 12, fontWeight: '700' },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 15,
  },
  botao: {
    paddingVertical: 14,
    borderRadius: 12,
    alignItems: 'center',
    marginTop: 8,
  },
  botaoTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
