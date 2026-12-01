import { MaterialIcons } from '@expo/vector-icons';
import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  Lancamento,
  LancamentoItem,
  TipoLancamento,
  descricaoExibicao,
  numeroParcela,
} from '../model/types';
import { useServicos } from '../viewmodel/appContext';
import { IconeCategoria } from './componentes';
import { useNavegacao } from './navegacao';
import { useTema } from './tema';
import {
  confirmarAlerta,
  formatarData,
  formatarMoeda,
  perguntarEscopoAlerta,
} from './util';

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
    <View style={{ gap: 14 }}>
      {grupos.map(([dia, lista]) => (
        <View key={dia.toISOString()}>
          <Text style={[estilos.tituloDia, { color: paleta.textoSuave }]}>
            {formatarData(dia)}
          </Text>
          <View
            style={[
              estilos.card,
              { backgroundColor: paleta.superficie, borderColor: paleta.borda },
            ]}
          >
            {lista.map((item, idx) => {
              const l = item.lancamento;
              const ehReceita = l.tipo === TipoLancamento.Receita;
              const corValor = ehReceita ? paleta.corReceita : paleta.corDespesa;
              const parcela = numeroParcela(l);
              return (
                <View
                  key={l.id ?? idx}
                  style={[
                    estilos.linha,
                    idx > 0 && {
                      borderTopWidth: StyleSheet.hairlineWidth,
                      borderTopColor: paleta.borda,
                    },
                  ]}
                >
                  <Pressable
                    style={estilos.conteudoLinha}
                    onPress={() => nav.abrir({ tipo: 'lancamentoForm', existente: l })}
                  >
                    <IconeCategoria icone={item.icone} cor={item.cor} tamanho={40} />
                    <View style={estilos.info}>
                      <View style={estilos.tituloRow}>
                        <Text
                          style={[estilos.descricao, { color: paleta.texto }]}
                          numberOfLines={1}
                        >
                          {l.descricao}
                        </Text>
                        {parcela ? (
                          <View
                            style={[
                              estilos.badge,
                              { backgroundColor: paleta.superficieSecundaria },
                            ]}
                          >
                            <Text style={[estilos.badgeTexto, { color: paleta.textoSuave }]}>
                              {parcela}
                            </Text>
                          </View>
                        ) : null}
                      </View>
                      <Text style={[estilos.sub, { color: paleta.textoSuave }]} numberOfLines={1}>
                        {[
                          mostrarOrigem ? item.contaNome : null,
                          l.despesaFixa ? 'Fixo' : null,
                          l.confirmado ? (ehReceita ? 'Recebido' : 'Pago') : 'Pendente',
                        ]
                          .filter(Boolean)
                          .join(' • ')}
                      </Text>
                    </View>
                    <Text style={[estilos.valor, { color: corValor }]}>
                      {ehReceita ? '+' : '-'} {formatarMoeda(l.valor)}
                    </Text>
                  </Pressable>

                  <View style={estilos.acoes}>
                    <Pressable onPress={() => alternarPago(l)} hitSlop={6}>
                      <MaterialIcons
                        name={l.confirmado ? 'check-circle' : 'radio-button-unchecked'}
                        size={22}
                        color={l.confirmado ? paleta.corReceita : paleta.textoSuave}
                      />
                    </Pressable>
                    <Pressable onPress={() => excluir(l)} hitSlop={6}>
                      <MaterialIcons name="delete-outline" size={20} color={paleta.corPerigo} />
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </View>
      ))}
    </View>
  );
}

const estilos = StyleSheet.create({
  tituloDia: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
    marginLeft: 4,
  },
  card: {
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: 'hidden',
  },
  linha: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 12,
    gap: 8,
  },
  conteudoLinha: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  info: {
    flex: 1,
  },
  tituloRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  descricao: {
    fontSize: 15,
    fontWeight: '600',
    flexShrink: 1,
  },
  badge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  badgeTexto: {
    fontSize: 11,
    fontWeight: '700',
  },
  sub: {
    fontSize: 12,
    marginTop: 2,
  },
  valor: {
    fontSize: 14,
    fontWeight: '700',
  },
  acoes: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingLeft: 4,
  },
});
