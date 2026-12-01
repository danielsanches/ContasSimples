import { MaterialIcons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  BackHandler,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

import { BackupAutomatico } from './src/model/backupAutomatico';
import { DestinoSafExpo, backupAutomaticoDisponivel } from './src/model/destinoSafExpo';
import { ExpoSqliteAdapter } from './src/model/expoDb';
import { criarSegurancaExpo } from './src/model/segurancaExpo';
import { ServicosApp, criarServicos } from './src/model/servicos';
import { BackupScreen } from './src/ui/BackupScreen';
import { BloqueioScreen } from './src/ui/BloqueioScreen';
import { CartaoMesScreen } from './src/ui/CartaoMesScreen';
import { CartoesScreen } from './src/ui/CartoesScreen';
import { CategoriasScreen } from './src/ui/CategoriasScreen';
import { ContasScreen } from './src/ui/ContasScreen';
import { HomeScreen } from './src/ui/HomeScreen';
import { LancamentoFormScreen } from './src/ui/LancamentoFormScreen';
import { LancamentosScreen } from './src/ui/LancamentosScreen';
import { MaisScreen } from './src/ui/MaisScreen';
import {
  AbaPrincipal,
  NavegacaoProvider,
  TelaEmpilhada,
} from './src/ui/navegacao';
import { PerfilScreen } from './src/ui/PerfilScreen';
import { RelatoriosScreen } from './src/ui/RelatoriosScreen';
import { ModoTema, TemaProvider, useTema } from './src/ui/tema';
import { AppProvider, useServicos } from './src/viewmodel/appContext';
import { useSeguranca } from './src/viewmodel/useSeguranca';

const CHAVE_TEMA = 'tema';

const ABAS: { id: AbaPrincipal; rotulo: string; icone: string }[] = [
  { id: 'home', rotulo: 'Início', icone: 'home' },
  { id: 'lancamentos', rotulo: 'Lançamentos', icone: 'receipt-long' },
  { id: 'relatorios', rotulo: 'Relatórios', icone: 'pie-chart' },
  { id: 'mais', rotulo: 'Mais', icone: 'more-horiz' },
];

function AppShell() {
  const { paleta } = useTema();
  const servicos = useServicos();
  const seguranca = useSeguranca(servicos.seguranca ?? null, {
    observarAppState: true,
  });
  const [aba, setAba] = useState<AbaPrincipal>('home');
  const [pilha, setPilha] = useState<TelaEmpilhada[]>([]);

  const abrir = useCallback((tela: TelaEmpilhada) => {
    setPilha((atual) => [...atual, tela]);
  }, []);

  const voltar = useCallback(() => {
    setPilha((atual) => (atual.length > 0 ? atual.slice(0, -1) : atual));
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (pilha.length > 0) {
        voltar();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [pilha.length, voltar]);

  const nav = useMemo(
    () => ({ aba, irParaAba: setAba, abrir, voltar }),
    [aba, abrir, voltar],
  );

  const topo = pilha[pilha.length - 1] ?? null;

  const renderTela = () => {
    if (topo) {
      switch (topo.tipo) {
        case 'lancamentoForm':
          return (
            <LancamentoFormScreen
              existente={topo.existente}
              tipoInicial={topo.tipoLancamento}
            />
          );
        case 'cartaoMes':
          return (
            <CartaoMesScreen
              cartao={topo.cartao}
              ano={topo.ano}
              mes={topo.mes}
            />
          );
        case 'contas':
          return <ContasScreen />;
        case 'cartoes':
          return <CartoesScreen />;
        case 'categorias':
          return <CategoriasScreen />;
        case 'backup':
          return <BackupScreen />;
        case 'perfil':
          return <PerfilScreen />;
      }
    }

    switch (aba) {
      case 'home':
        return <HomeScreen />;
      case 'lancamentos':
        return <LancamentosScreen />;
      case 'relatorios':
        return <RelatoriosScreen />;
      case 'mais':
        return <MaisScreen />;
    }
  };

  if (seguranca.bloqueado) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: paleta.fundo }}
        edges={['top', 'bottom']}
      >
        <StatusBar style={paleta.escuro ? 'light' : 'dark'} />
        <BloqueioScreen aoDesbloquear={seguranca.desbloquear} />
      </SafeAreaView>
    );
  }

  return (
    <NavegacaoProvider valor={nav}>
      <SafeAreaView
        style={{ flex: 1, backgroundColor: paleta.superficie }}
        edges={['top', 'bottom']}
      >
        <StatusBar style={paleta.escuro ? 'light' : 'dark'} />
        <View style={{ flex: 1, backgroundColor: paleta.fundo }}>{renderTela()}</View>

        {!topo ? (
          <View
            style={[
              estilos.tabBar,
              {
                backgroundColor: paleta.superficie,
                borderTopColor: paleta.borda,
              },
            ]}
          >
            {ABAS.map((item) => {
              const ativa = item.id === aba;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => setAba(item.id)}
                  style={estilos.tabItem}
                >
                  <View
                    style={[
                      estilos.tabPill,
                      ativa && {
                        backgroundColor: paleta.escuro ? '#14532D' : '#DCFCE7',
                      },
                    ]}
                  >
                    <MaterialIcons
                      name={item.icone as any}
                      size={22}
                      color={
                        ativa
                          ? paleta.escuro
                            ? '#FFFFFF'
                            : '#15803D'
                          : paleta.textoSuave
                      }
                    />
                  </View>
                  <Text
                    style={[
                      estilos.tabTexto,
                      {
                        color: ativa ? paleta.texto : paleta.textoSuave,
                        fontWeight: ativa ? '700' : '500',
                      },
                    ]}
                  >
                    {item.rotulo}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : null}
      </SafeAreaView>
    </NavegacaoProvider>
  );
}

export default function App() {
  const [servicos, setServicos] = useState<ServicosApp | null>(null);
  const [modoTema, setModoTema] = useState<ModoTema>('system');
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const db = await ExpoSqliteAdapter.abrir();
        const s = await criarServicos(db, 'Usuário', {
          seguranca: (repo) => criarSegurancaExpo(repo),
          automatico: backupAutomaticoDisponivel
            ? (repo, backup) =>
                new BackupAutomatico(repo, backup, new DestinoSafExpo())
            : undefined,
        });
        // Garantia ao abrir o app: grava backup semanal se já estiver vencido.
        void s.automatico?.executarSeVencido().catch(() => {});
        const temaSalvo = await s.repo.obterPreferencia(CHAVE_TEMA);
        if (!ativo) return;
        if (temaSalvo === 'light' || temaSalvo === 'dark' || temaSalvo === 'system') {
          setModoTema(temaSalvo);
        }
        setServicos(s);
      } catch (e) {
        if (ativo) setErro(String(e));
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const definirModoTema = useCallback(
    async (novo: ModoTema) => {
      setModoTema(novo);
      if (servicos) {
        await servicos.repo.salvarPreferencia(CHAVE_TEMA, novo);
      }
    },
    [servicos],
  );

  if (erro) {
    return (
      <View style={estilos.centro}>
        <Text style={{ color: '#DC2626', padding: 20 }}>
          Erro ao iniciar o banco: {erro}
        </Text>
      </View>
    );
  }

  if (!servicos) {
    return (
      <View style={estilos.centro}>
        <ActivityIndicator size="large" color="#16A34A" />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AppProvider servicos={servicos}>
        <TemaProvider modo={modoTema} definirModo={definirModoTema}>
          <AppShell />
        </TemaProvider>
      </AppProvider>
    </SafeAreaProvider>
  );
}

const estilos = StyleSheet.create({
  centro: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  tabBar: {
    flexDirection: 'row',
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingVertical: 8,
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  tabPill: {
    paddingHorizontal: 18,
    paddingVertical: 4,
    borderRadius: 16,
  },
  tabTexto: {
    fontSize: 11,
    fontWeight: '600',
  },
});
