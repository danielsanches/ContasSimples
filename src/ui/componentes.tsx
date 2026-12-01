import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { nomeMes } from '../model/types';
import { useTema } from './tema';
import { CORES_DISPONIVEIS, NOMES_ICONES, iconeMaterialDe } from './util';

export function IconeCategoria({
  icone,
  cor,
  tamanho = 40,
}: {
  icone: string;
  cor: string;
  tamanho?: number;
}) {
  return (
    <View
      style={{
        width: tamanho,
        height: tamanho,
        borderRadius: tamanho / 2,
        backgroundColor: `${cor}26`,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <MaterialIcons
        name={iconeMaterialDe(icone) as any}
        size={Math.round(tamanho * 0.55)}
        color={cor}
      />
    </View>
  );
}

export function CabecalhoTela({
  titulo,
  aoVoltar,
  direita,
}: {
  titulo: string;
  aoVoltar?: () => void;
  direita?: React.ReactNode;
}) {
  const { paleta } = useTema();
  return (
    <View
      style={[
        estilos.cabecalho,
        { backgroundColor: paleta.superficie, borderBottomColor: paleta.borda },
      ]}
    >
      {aoVoltar ? (
        <Pressable onPress={aoVoltar} style={estilos.botaoIcone} hitSlop={8}>
          <MaterialIcons name="arrow-back" size={24} color={paleta.texto} />
        </Pressable>
      ) : null}
      <Text style={[estilos.tituloCabecalho, { color: paleta.texto }]} numberOfLines={1}>
        {titulo}
      </Text>
      {direita}
    </View>
  );
}

export function SeletorMes({
  ano,
  mes,
  aoMudar,
}: {
  ano: number;
  mes: number;
  aoMudar: (ano: number, mes: number) => void;
}) {
  const { paleta } = useTema();
  const hoje = new Date();
  const ehAtual = ano === hoje.getFullYear() && mes === hoje.getMonth() + 1;

  const mover = (delta: number) => {
    const d = new Date(ano, mes - 1 + delta, 1);
    aoMudar(d.getFullYear(), d.getMonth() + 1);
  };

  return (
    <View style={estilos.seletorMes}>
      <Pressable
        onPress={() => mover(-1)}
        style={[estilos.botaoMes, { backgroundColor: paleta.superficieSecundaria }]}
      >
        <MaterialIcons name="chevron-left" size={24} color={paleta.texto} />
      </Pressable>

      <Pressable
        onPress={ehAtual ? undefined : () => aoMudar(hoje.getFullYear(), hoje.getMonth() + 1)}
        style={estilos.centroMes}
      >
        <Text style={[estilos.nomeMes, { color: paleta.texto }]}>{nomeMes(mes)}</Text>
        <Text style={[estilos.subMes, { color: paleta.textoSuave }]}>
          {ehAtual ? `${ano} • mês atual` : `${ano} • toque para voltar a hoje`}
        </Text>
      </Pressable>

      <Pressable
        onPress={() => mover(1)}
        style={[estilos.botaoMes, { backgroundColor: paleta.superficieSecundaria }]}
      >
        <MaterialIcons name="chevron-right" size={24} color={paleta.texto} />
      </Pressable>
    </View>
  );
}

export function FaixaDestaque({
  cor,
  children,
}: {
  cor?: string;
  children: React.ReactNode;
}) {
  const { paleta } = useTema();
  return (
    <View
      style={[
        estilos.faixa,
        { backgroundColor: cor ?? paleta.primaria },
      ]}
    >
      {children}
    </View>
  );
}

export function BotaoSegmentado<T extends string | number | boolean>({
  opcoes,
  selecionado,
  aoSelecionar,
}: {
  opcoes: { valor: T; rotulo: string }[];
  selecionado: T;
  aoSelecionar: (valor: T) => void;
}) {
  const { paleta } = useTema();
  return (
    <View
      style={[
        estilos.segmentado,
        { backgroundColor: paleta.superficieSecundaria, borderColor: paleta.borda },
      ]}
    >
      {opcoes.map((o) => {
        const ativo = o.valor === selecionado;
        return (
          <Pressable
            key={String(o.valor)}
            onPress={() => aoSelecionar(o.valor)}
            style={[
              estilos.segmentoItem,
              ativo && { backgroundColor: paleta.primaria },
            ]}
          >
            <Text
              style={[
                estilos.segmentoTexto,
                { color: ativo ? '#FFFFFF' : paleta.texto },
              ]}
            >
              {o.rotulo}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function SeletorCor({
  selecionada,
  aoEscolher,
}: {
  selecionada: string;
  aoEscolher: (cor: string) => void;
}) {
  return (
    <View style={estilos.grade}>
      {CORES_DISPONIVEIS.map((cor) => {
        const ativa = cor.toLowerCase() === selecionada.toLowerCase();
        return (
          <Pressable
            key={cor}
            onPress={() => aoEscolher(cor)}
            style={[
              estilos.bolinhaCor,
              { backgroundColor: cor },
              ativa && estilos.bolinhaCorAtiva,
            ]}
          >
            {ativa ? <MaterialIcons name="check" size={16} color="#FFFFFF" /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export function SeletorIcone({
  selecionado,
  cor,
  aoEscolher,
}: {
  selecionado: string;
  cor: string;
  aoEscolher: (icone: string) => void;
}) {
  const { paleta } = useTema();
  return (
    <View style={estilos.grade}>
      {NOMES_ICONES.map((icone) => {
        const ativo = icone === selecionado;
        return (
          <Pressable
            key={icone}
            onPress={() => aoEscolher(icone)}
            style={[
              estilos.itemIcone,
              {
                borderColor: ativo ? cor : paleta.borda,
                backgroundColor: ativo ? `${cor}22` : 'transparent',
              },
            ]}
          >
            <MaterialIcons
              name={iconeMaterialDe(icone) as any}
              size={20}
              color={ativo ? cor : paleta.textoSuave}
            />
          </Pressable>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  cabecalho: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 10,
  },
  botaoIcone: {
    padding: 4,
  },
  tituloCabecalho: {
    flex: 1,
    fontSize: 19,
    fontWeight: '700',
  },
  seletorMes: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    gap: 8,
  },
  botaoMes: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centroMes: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 4,
  },
  nomeMes: {
    fontSize: 17,
    fontWeight: '800',
  },
  subMes: {
    fontSize: 11,
    marginTop: 2,
  },
  faixa: {
    borderRadius: 18,
    padding: 18,
  },
  segmentado: {
    flexDirection: 'row',
    borderRadius: 12,
    padding: 3,
    borderWidth: 1,
  },
  segmentoItem: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: 9,
    alignItems: 'center',
  },
  segmentoTexto: {
    fontSize: 13,
    fontWeight: '700',
  },
  grade: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  bolinhaCor: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bolinhaCorAtiva: {
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  itemIcone: {
    width: 38,
    height: 38,
    borderRadius: 10,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
