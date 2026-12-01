import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { BotaoSegmentado, CabecalhoTela } from './componentes';
import { TelaEmpilhada, useNavegacao } from './navegacao';
import { ModoTema, useTema } from './tema';

export function MaisScreen() {
  const { modo, paleta, definirModo } = useTema();
  const nav = useNavegacao();

  const itens: { titulo: string; icone: string; tela: TelaEmpilhada }[] = [
    { titulo: 'Contas', icone: 'account-balance-wallet', tela: { tipo: 'contas' } },
    { titulo: 'Cartões de crédito', icone: 'credit-card', tela: { tipo: 'cartoes' } },
    { titulo: 'Categorias', icone: 'category', tela: { tipo: 'categorias' } },
    { titulo: 'Backup e restauração', icone: 'backup', tela: { tipo: 'backup' } },
    { titulo: 'Meu perfil', icone: 'person-outline', tela: { tipo: 'perfil' } },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: paleta.fundo }}>
      <CabecalhoTela titulo="Mais" />

      <ScrollView contentContainerStyle={estilos.lista}>
        <View
          style={[
            estilos.card,
            { backgroundColor: paleta.superficie, borderColor: paleta.borda },
          ]}
        >
          {itens.map((item, idx) => (
            <Pressable
              key={item.titulo}
              onPress={() => nav.abrir(item.tela)}
              style={[
                estilos.linha,
                idx > 0 && {
                  borderTopWidth: StyleSheet.hairlineWidth,
                  borderTopColor: paleta.borda,
                },
              ]}
            >
              <MaterialIcons
                name={item.icone as any}
                size={22}
                color={paleta.primaria}
              />
              <Text style={[estilos.titulo, { color: paleta.texto }]}>
                {item.titulo}
              </Text>
              <MaterialIcons
                name="chevron-right"
                size={22}
                color={paleta.textoSuave}
              />
            </Pressable>
          ))}
        </View>

        <View
          style={[
            estilos.card,
            {
              backgroundColor: paleta.superficie,
              borderColor: paleta.borda,
              padding: 14,
              gap: 10,
            },
          ]}
        >
          <Text style={[estilos.secao, { color: paleta.texto }]}>Aparência</Text>
          <BotaoSegmentado<ModoTema>
            opcoes={[
              { valor: 'system', rotulo: 'Auto' },
              { valor: 'light', rotulo: 'Claro' },
              { valor: 'dark', rotulo: 'Escuro' },
            ]}
            selecionado={modo}
            aoSelecionar={(m) => void definirModo(m)}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const estilos = StyleSheet.create({
  lista: { padding: 16, gap: 16 },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 15,
  },
  titulo: { flex: 1, fontSize: 15, fontWeight: '600' },
  secao: { fontSize: 14, fontWeight: '700' },
});
