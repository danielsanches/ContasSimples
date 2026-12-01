import { MaterialIcons } from '@expo/vector-icons';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  PanResponder,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import {
  Lancamento,
  LancamentoItem,
  TipoLancamento,
  descricaoExibicao,
  nomeMes,
  numeroParcela,
} from '../model/types';
import { useServicos } from '../viewmodel/appContext';
import { IconeCategoria } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import {
  confirmarAlerta,
  formatarMoeda,
  perguntarEscopoAlerta,
} from './util';

const DIAS_SEMANA = [
  'Domingo',
  'Segunda-feira',
  'Terça-feira',
  'Quarta-feira',
  'Quinta-feira',
  'Sexta-feira',
  'Sábado',
] as const;

const LARGURA_ACAO = 72;
const LARGURA_ACOES = LARGURA_ACAO * 3;

function formatarCabecalhoDia(d: Date): string {
  const semana = DIAS_SEMANA[d.getDay()];
  const mes = nomeMes(d.getMonth() + 1).toLowerCase();
  return `${semana}, ${d.getDate()} de ${mes}`;
}

function agruparPorDia(itens: LancamentoItem[]): [Date, LancamentoItem[]][] {
  const grupos: [Date, LancamentoItem[]][] = [];
  for (const item of itens) {
    const d = item.lancamento.data;
    const chave = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
    const ultimo = grupos[grupos.length - 1];
    if (
      ultimo &&
      `${ultimo[0].getFullYear()}-${ultimo[0].getMonth()}-${ultimo[0].getDate()}` === chave
    ) {
      ultimo[1].push(item);
    } else {
      grupos.push([new Date(d.getFullYear(), d.getMonth(), d.getDate()), [item]]);
    }
  }
  return grupos;
}

function LinhaDeslizavel({
  item,
  mostrarOrigem,
  aberta,
  aoAbrir,
  aoFechar,
  aoAlternarPago,
  aoEditar,
  aoExcluir,
}: {
  item: LancamentoItem;
  mostrarOrigem: boolean;
  aberta: boolean;
  aoAbrir: () => void;
  aoFechar: () => void;
  aoAlternarPago: () => void;
  aoEditar: () => void;
  aoExcluir: () => void;
}) {
  const { paleta } = useTema();
  const l = item.lancamento;
  const ehReceita = l.tipo === TipoLancamento.Receita;
  const corValor = ehReceita ? paleta.corReceita : paleta.corDespesa;
  const parcela = numeroParcela(l);

  const tx = useRef(new Animated.Value(0)).current;
  const abertaRef = useRef(aberta);
  abertaRef.current = aberta;

  const animarPara = (destino: number) => {
    Animated.spring(tx, {
      toValue: destino,
      useNativeDriver: true,
      bounciness: 0,
      speed: 22,
    }).start();
  };

  useEffect(() => {
    animarPara(aberta ? -LARGURA_ACOES : 0);
  }, [aberta]);

  const panResponder = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_ev, g) =>
          Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy) * 1.4,
        onPanResponderMove: (_ev, g) => {
          const base = abertaRef.current ? -LARGURA_ACOES : 0;
          const next = Math.max(-LARGURA_ACOES, Math.min(0, base + g.dx));
          tx.setValue(next);
        },
        onPanResponderRelease: (_ev, g) => {
          const base = abertaRef.current ? -LARGURA_ACOES : 0;
          const pos = base + g.dx;
          if (pos < -LARGURA_ACOES * 0.35 || g.vx < -0.4) {
            aoAbrir();
            animarPara(-LARGURA_ACOES);
          } else {
            aoFechar();
            animarPara(0);
          }
        },
        onPanResponderTerminate: () => {
          animarPara(abertaRef.current ? -LARGURA_ACOES : 0);
        },
      }),
    [tx, aoAbrir, aoFechar],
  );

  return (
    <View style={estilos.swipeWrap}>
      {/* Ações reveladas ao deslizar para a esquerda */}
      <View style={estilos.acoesFundo}>
        <Pressable
          onPress={() => {
            aoFechar();
            aoAlternarPago();
          }}
          style={[
            estilos.acaoBtn,
            { backgroundColor: l.confirmado ? '#D97706' : '#16A34A' },
          ]}
        >
          <MaterialIcons
            name={l.confirmado ? 'schedule' : 'check-circle-outline'}
            size={20}
            color="#FFFFFF"
          />
          <Text style={estilos.acaoTexto}>
            {l.confirmado ? 'Pendente' : ehReceita ? 'Recebido' : 'Pago'}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => {
            aoFechar();
            aoEditar();
          }}
          style={[estilos.acaoBtn, { backgroundColor: '#2563EB' }]}
        >
          <MaterialIcons name="edit" size={20} color="#FFFFFF" />
          <Text style={estilos.acaoTexto}>Editar</Text>
        </Pressable>

        <Pressable
          onPress={() => {
            aoFechar();
            aoExcluir();
          }}
          style={[estilos.acaoBtn, { backgroundColor: '#DC2626' }]}
        >
          <MaterialIcons name="delete-outline" size={20} color="#FFFFFF" />
          <Text style={estilos.acaoTexto}>Remover</Text>
        </Pressable>
      </View>

      {/* Conteúdo principal deslizável */}
      <Animated.View
        {...panResponder.panHandlers}
        style={[
          estilos.conteudoCard,
          {
            backgroundColor: paleta.superficie,
            transform: [{ translateX: tx }],
          },
        ]}
      >
        <Pressable
          style={estilos.conteudoLinha}
          onPress={() => {
            if (aberta) {
              aoFechar();
            } else {
              aoEditar();
            }
          }}
        >
          <IconeCategoria icone={item.icone} cor={item.cor} tamanho={42} />

          <View style={estilos.info}>
            <Text
              style={[estilos.descricao, { color: paleta.texto }]}
              numberOfLines={1}
            >
              {l.descricao}
            </Text>
            <View style={estilos.subRow}>
              {mostrarOrigem && item.contaNome ? (
                <Text
                  style={[estilos.subTexto, { color: paleta.textoSuave }]}
                  numberOfLines={1}
                >
                  {item.contaNome}
                </Text>
              ) : null}
              {l.despesaFixa ? (
                <View
                  style={[
                    estilos.pill,
                    { backgroundColor: paleta.superficieSecundaria },
                  ]}
                >
                  <Text style={[estilos.pillTexto, { color: paleta.corReceita }]}>
                    Fixa
                  </Text>
                </View>
              ) : null}
              {parcela ? (
                <View
                  style={[
                    estilos.pill,
                    { backgroundColor: paleta.superficieSecundaria },
                  ]}
                >
                  <Text style={[estilos.pillTexto, { color: paleta.textoSuave }]}>
                    {parcela}
                  </Text>
                </View>
              ) : null}
            </View>
          </View>

          <View style={estilos.direita}>
            <Text style={[estilos.valor, { color: corValor }]}>
              {ehReceita ? '' : '- '}
              {formatarMoeda(l.valor)}
            </Text>
            <View style={estilos.statusRow}>
              <MaterialIcons
                name={l.confirmado ? 'check-circle' : 'schedule'}
                size={13}
                color={l.confirmado ? paleta.corReceita : paleta.corPendente}
              />
              <Text
                style={[
                  estilos.statusTexto,
                  { color: l.confirmado ? paleta.corReceita : paleta.corPendente },
                ]}
              >
                {l.confirmado ? (ehReceita ? 'Recebido' : 'Pago') : 'Pendente'}
              </Text>
            </View>
          </View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function ListaLancamentosPorDia({
  itens,
  mostrarOrigem = true,
}: {
  itens: LancamentoItem[];
  mostrarOrigem?: boolean;
}) {
  const { paleta } = useTema();
  const servicos = useServicos();
  const nav = useNavegacao();
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const grupos = agruparPorDia(itens);

  const alternarPago = async (l: Lancamento) => {
    if (l.id == null) return;
    await servicos.repo.alternarPagamento(l.id);
    servicos.mudancas.notificar();
  };

  const excluir = async (l: Lancamento) => {
    if (l.id == null) return;
    const temProximos =
      l.despesaFixa || (await servicos.repo.temOcorrenciasPosteriores(l.id));

    let proximos = false;
    if (temProximos) {
      const escolha = await perguntarEscopoAlerta('Excluir');
      if (escolha == null) return;
      proximos = escolha;
    } else {
      const ok = await confirmarAlerta(
        'Excluir lançamento',
        `Excluir "${descricaoExibicao(l)}"?`,
        'Excluir',
      );
      if (!ok) return;
    }

    await servicos.repo.excluirLancamento(l.id, proximos);
    servicos.mudancas.notificar();
  };

  return (
    <View style={{ gap: 16 }}>
      {grupos.map(([dia, lista]) => {
        const saldoDia = lista.reduce(
          (acc, i) =>
            acc +
            (i.lancamento.tipo === TipoLancamento.Receita
              ? i.lancamento.valor
              : -i.lancamento.valor),
          0,
        );
        return (
          <View key={dia.toISOString()}>
            <View style={estilos.headerDia}>
              <Text style={[estilos.tituloDia, { color: paleta.texto }]}>
                {formatarCabecalhoDia(dia)}
              </Text>
              <Text
                style={[
                  estilos.saldoDia,
                  { color: saldoDia >= 0 ? paleta.corReceita : paleta.corDespesa },
                ]}
              >
                {formatarMoeda(saldoDia)}
              </Text>
            </View>

            <View
              style={[
                estilos.card,
                { backgroundColor: paleta.superficie, borderColor: paleta.borda },
              ]}
            >
              {lista.map((item, idx) => {
                const l = item.lancamento;
                const chave = `${l.id ?? idx}`;
                return (
                  <View
                    key={chave}
                    style={
                      idx > 0
                        ? {
                            borderTopWidth: StyleSheet.hairlineWidth,
                            borderTopColor: paleta.borda,
                          }
                        : undefined
                    }
                  >
                    <LinhaDeslizavel
                      item={item}
                      mostrarOrigem={mostrarOrigem}
                      aberta={abertaId === chave}
                      aoAbrir={() => setAbertaId(chave)}
                      aoFechar={() =>
                        setAbertaId((atual) => (atual === chave ? null : atual))
                      }
                      aoAlternarPago={() => void alternarPago(l)}
                      aoEditar={() =>
                        nav.abrir({ tipo: 'lancamentoForm', existente: l })
                      }
                      aoExcluir={() => void excluir(l)}
                    />
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
    </View>
  );
}

const estilos = StyleSheet.create({
  headerDia: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
    paddingHorizontal: 4,
  },
  tituloDia: {
    fontSize: 13,
    fontWeight: '700',
  },
  saldoDia: {
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  swipeWrap: {
    position: 'relative',
    overflow: 'hidden',
  },
  acoesFundo: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    right: 0,
    width: LARGURA_ACOES,
    flexDirection: 'row',
  },
  acaoBtn: {
    width: LARGURA_ACAO,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  acaoTexto: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  conteudoCard: {
    width: '100%',
  },
  conteudoLinha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 14,
    gap: 12,
  },
  info: {
    flex: 1,
  },
  descricao: {
    fontSize: 15,
    fontWeight: '600',
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 4,
    flexWrap: 'wrap',
  },
  subTexto: {
    fontSize: 12,
  },
  pill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  pillTexto: {
    fontSize: 11,
    fontWeight: '700',
  },
  direita: {
    alignItems: 'flex-end',
    gap: 4,
  },
  valor: {
    fontSize: 15,
    fontWeight: '700',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  statusTexto: {
    fontSize: 11,
    fontWeight: '600',
  },
});
