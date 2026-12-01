import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { useTema } from './tema';

export function BloqueioScreen({
  aoDesbloquear,
}: {
  aoDesbloquear: () => Promise<boolean>;
}) {
  const { paleta } = useTema();

  useEffect(() => {
    void aoDesbloquear();
  }, [aoDesbloquear]);

  return (
    <View style={[estilos.container, { backgroundColor: paleta.fundo }]}>
      <View
        style={[
          estilos.circulo,
          { backgroundColor: `${paleta.primaria}22` },
        ]}
      >
        <MaterialIcons name="lock-outline" size={44} color={paleta.primaria} />
      </View>
      <Text style={[estilos.titulo, { color: paleta.texto }]}>Contas Simples</Text>
      <Text style={[estilos.sub, { color: paleta.textoSuave }]}>
        App bloqueado. Confirme sua identidade para continuar.
      </Text>
      <Pressable
        onPress={() => void aoDesbloquear()}
        style={[estilos.botao, { backgroundColor: paleta.primaria }]}
      >
        <MaterialIcons name="fingerprint" size={22} color="#FFFFFF" />
        <Text style={estilos.botaoTexto}>Desbloquear</Text>
      </Pressable>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    gap: 12,
  },
  circulo: {
    width: 88,
    height: 88,
    borderRadius: 44,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  titulo: { fontSize: 22, fontWeight: '800' },
  sub: { fontSize: 14, textAlign: 'center', lineHeight: 20 },
  botao: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 24,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 12,
  },
  botaoTexto: { color: '#FFFFFF', fontSize: 15, fontWeight: '700' },
});
