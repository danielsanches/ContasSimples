import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { useTema } from './tema';
import { formatarMoeda } from './util';

export interface FatiaRosca {
  valor: number;
  cor: string;
}

function polarParaCartesiano(
  cx: number,
  cy: number,
  raio: number,
  anguloGraus: number,
): { x: number; y: number } {
  const rad = ((anguloGraus - 90) * Math.PI) / 180;
  return {
    x: cx + raio * Math.cos(rad),
    y: cy + raio * Math.sin(rad),
  };
}

function caminhoArco(
  cx: number,
  cy: number,
  raio: number,
  inicioGraus: number,
  fimGraus: number,
): string {
  const p1 = polarParaCartesiano(cx, cy, raio, inicioGraus);
  const p2 = polarParaCartesiano(cx, cy, raio, fimGraus);
  const arcoGrande = fimGraus - inicioGraus > 180 ? 1 : 0;
  return `M ${p1.x} ${p1.y} A ${raio} ${raio} 0 ${arcoGrande} 1 ${p2.x} ${p2.y}`;
}

/**
 * Gráfico circular estilo rosca (donut) equivalente ao PieChart do app Flutter,
 * com separação entre fatias e rótulo + valor total centralizados.
 */
export function GraficoRosca({
  fatias,
  rotulo,
  total,
  tamanho = 196,
  espessura = 24,
}: {
  fatias: FatiaRosca[];
  rotulo: string;
  total: number;
  tamanho?: number;
  espessura?: number;
}) {
  const { paleta } = useTema();
  const validas = fatias.filter((f) => f.valor > 0);
  const soma = validas.reduce((acc, f) => acc + f.valor, 0);

  const centro = tamanho / 2;
  const raio = (tamanho - espessura) / 2 - 2;
  const gapGraus = validas.length > 1 ? 2.2 : 0;

  let anguloAtual = 0;

  return (
    <View style={[estilos.wrap, { width: tamanho, height: tamanho }]}>
      <Svg width={tamanho} height={tamanho}>
        <G>
          {validas.length === 0 || soma <= 0 ? (
            <Circle
              cx={centro}
              cy={centro}
              r={raio}
              stroke={paleta.superficieSecundaria}
              strokeWidth={espessura}
              fill="none"
            />
          ) : validas.length === 1 ? (
            <Circle
              cx={centro}
              cy={centro}
              r={raio}
              stroke={validas[0].cor}
              strokeWidth={espessura}
              fill="none"
            />
          ) : (
            validas.map((f, idx) => {
              const proporcao = f.valor / soma;
              const varredura = Math.max(1.5, proporcao * 360);
              const inicio = anguloAtual + gapGraus / 2;
              const fim = anguloAtual + varredura - gapGraus / 2;
              anguloAtual += varredura;
              if (fim <= inicio) return null;
              return (
                <Path
                  key={idx}
                  d={caminhoArco(centro, centro, raio, inicio, fim)}
                  stroke={f.cor}
                  strokeWidth={espessura}
                  strokeLinecap="butt"
                  fill="none"
                />
              );
            })
          )}
        </G>
      </Svg>

      <View style={estilos.centro} pointerEvents="none">
        <Text style={[estilos.rotulo, { color: paleta.textoSuave }]}>{rotulo}</Text>
        <Text
          style={[estilos.valor, { color: paleta.texto }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {formatarMoeda(total)}
        </Text>
      </View>
    </View>
  );
}

const estilos = StyleSheet.create({
  wrap: {
    alignSelf: 'center',
    alignItems: 'center',
    justifyContent: 'center',
    marginVertical: 8,
  },
  centro: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 26,
  },
  rotulo: {
    fontSize: 12,
    fontWeight: '500',
  },
  valor: {
    fontSize: 17,
    fontWeight: '800',
    marginTop: 2,
  },
});
