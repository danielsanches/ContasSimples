# Progresso — Contas Simples (React Native / Expo + MVVM)

App de controle financeiro pessoal (Android, offline-first em SQLite) portado do projeto Flutter `D:\Git-Daniel\ControleDeContasApp`, mantendo compatibilidade total com o backup JSON versão 1.

## 2026-12-01 — Etapa 1: Model, SQLite v5, Backup v1, ViewModels MVVM e testes
- Projeto Expo SDK 58 + TypeScript + `expo-sqlite` + `vitest` criado em `D:\Git-Daniel\ContasSimples`.
- **Model (`src/model/`):**
  - `types.ts`: entidades, enums, centavos (`number` inteiro), `faturaDe`, `fechamentoDaFatura`, `separarParcela`, `separarCartoes`.
  - `db.ts` + `expoDb.ts`: interface `SqliteDb` desacoplada (`ExpoSqliteAdapter` para mobile, `NodeSqliteAdapter` com `node:sqlite` para testes).
  - `banco.ts`: schema SQLite v5, migrações v1->v5, `atribuirSeries` e `semearPadrao`.
  - `repositorio.ts`: contas, cartões, categorias, lançamentos, parcelas (arredondamento na última), fixos (24 meses + recorrência sob demanda), séries, edição/exclusão "este e os próximos", `recorrencias_excluidas`, pagar fatura e desfazer.
  - `relatorio.ts`: agrupamento por categoria pai/subcategorias, evolução diária/semanal/mensal e alternância `fatura` vs `compra`.
  - `backup.ts` + `backupAutomatico.ts`: exportação/restauração JSON versão 1 (compatível com Flutter e sistema web) + orquestração de backup semanal.
- **ViewModels MVVM (`src/viewmodel/`):**
  - `appContext.tsx` (`AppProvider`, `useServicos`, `useRecarregarAoMudar`) + 10 hooks ViewModel (`useHomeViewModel`, `useLancamentosViewModel`, `useCartaoMesViewModel`, `useLancamentoFormViewModel`, `useRelatoriosViewModel`, `useContasViewModel`, `useCartoesViewModel`, `useCategoriasViewModel`, `useBackupViewModel`, `usePerfilViewModel`).
- **Validado:** `npm run typecheck` (`tsc --noEmit`) limpo; `npm test` (12 testes reais em SQLite passando).
- **Próximo passo (Etapa 2):** implementar as Views React Native em `src/ui/` conectadas aos ViewModels, navegação por abas/pilha, tema claro/escuro, biometria (`expo-local-authentication`) e validação no Android.

## 2026-12-01 — Etapa 2: Views React Native conectadas aos ViewModels MVVM
- Pacotes Expo instalados: `react-native-safe-area-context`, `@expo/vector-icons`, `expo-document-picker`, `expo-file-system`, `expo-sharing`.
- Base visual em `src/ui/`: `tema.tsx` (claro/escuro/auto persistido em `preferencias`), `util.ts` (moeda, máscara, datas, mapa `bi-*` -> `MaterialIcons`, alertas de confirmação e escopo), `componentes.tsx` (`IconeCategoria`, `SeletorMes`, `FaixaDestaque`, `BotaoSegmentado`, `SeletorCor`, `SeletorIcone`, `CabecalhoTela`) e `navegacao.tsx` (abas + pilha leve com suporte ao botão voltar do Android via `BackHandler`).
- Todas as telas implementadas em `src/ui/` conectadas aos ViewModels: `HomeScreen`, `LancamentosScreen`, `ListaLancamentosPorDia`, `CartaoMesScreen`, `LancamentoFormScreen` (Pago desmarcado por padrão, aviso do mês/vencimento da fatura e seletor de categoria com ícones/subcategorias), `RelatoriosScreen` (fatura vs compra, expansão por subcategoria, evolução em barras), `ContasScreen`, `CartoesScreen`, `CategoriasScreen`, `BackupScreen` (exportar/compartilhar/restaurar JSON v1), `PerfilScreen` e `MaisScreen`.
- `App.tsx` inicializa `ExpoSqliteAdapter`, `criarServicos`, tema persistido e o shell de navegação.
- Fora do escopo nesta etapa: bloqueio por biometria (`expo-local-authentication`) e backup automático em pasta SAF/background (Android).
- Validado: `npm run typecheck` (`tsc --noEmit`) limpo; `npm test` (12/12 passando). Pendente: executar em aparelho/emulador Android (`npm run android`).

## 2026-12-01 — Etapa 3: Paridade final (biometria, DatePicker, filtros, backup SAF, ícone) e revisão
- Identidade e ícone: `assets/icone.png` copiado do Flutter; `app.json` configurado (`Contas Simples`, `com.daniel.contassimples`, ícone adaptativo `#16A34A`, `userInterfaceStyle: "automatic"`).
- Biometria: `SegurancaServico` (`src/model/seguranca.ts`), adaptador `expo-local-authentication` (`src/model/segurancaExpo.ts`), hook `useSeguranca` (carência 15s via `AppState`), `BloqueioScreen` e toggle em `MaisScreen`.
- Formulário e Relatórios: `DateTimePicker` nativo + `KeyboardAvoidingView` em `LancamentoFormScreen`; modal completo de filtros (situação, categoria, subcategoria, cartão) com badge em `RelatoriosScreen`.
- Backup automático SAF Android: `DestinoSafExpo` (`expo-file-system` `Directory`/`File`), card completo em `BackupScreen` e execução automática ao abrir o app (`executarSeVencido`) em `App.tsx`.
- Revisão: corrigido efeito de carga em `useLancamentoFormViewModel` (evita recarga ao trocar tipo) e renomeado `vitest.config.mts` (0 warnings).
- Validado: `npm run typecheck` limpo; `npm test` (14/14 testes em 4 arquivos, incluindo `tests/seguranca.test.ts`). Pendente: teste em aparelho físico Android (biometria, SAF, teclado e build APK).

## 2026-12-01 — Correções pós-revisão Android (Alert > 3 botões, SAF overwrite, AppState)
- Criado `MenuAcoesModal` (bottom sheet) em `src/ui/componentes.tsx` e aplicado em `ContasScreen`, `CartoesScreen` e `CategoriasScreen` (no Android, `Alert.alert` descarta botões acima de 3).
- `DestinoSafExpo.gravar`: verifica se já existe arquivo com o mesmo nome na pasta via `dir.list()` e remove antes de recriar, evitando erro ou duplicata `... (1).json` ao rodar backup duas vezes no mesmo dia.
- `useSeguranca`: opção `observarAppState` ativada apenas em `AppShell` (`App.tsx`), eliminando listener duplicado quando `MaisScreen` está montada.
- Validado: `npm run typecheck` limpo; `npm test` (14/14 passando). Pendente: validação em aparelho Android.

## 2026-12-01 — Paridade visual com Flutter (gráfico circular e swipe nos lançamentos)
- Instalado `react-native-svg` e criado `GraficoRosca` (`src/ui/GraficoRosca.tsx`), integrado em `HomeScreen` (Total + maiores gastos) e `RelatoriosScreen` (Despesas/Receitas + lista expansível).
- `ListaLancamentosPorDia`: cabeçalho com dia da semana + saldo líquido do dia, linhas limpas (pill `Fixa`, status `Pendente`/`Pago`) e gesto de deslizar para a esquerda (`PanResponder` + `Animated`) revelando `Pago/Pendente`, `Editar` e `Remover`.
- Tema escuro ajustado para a paleta verde-escura do Flutter (`#0D1310` / `#141D18`) e pill de destaque na barra de abas em `App.tsx`.
- Validado: `npm run typecheck`, `npm test` (14/14) e build APK `arm64-v8a-release`.

## 2026-12-03 — Preparação para publicação na Google Play Store (EAS Build)
- Ícones gerados em alta resolução a partir de `assets/icone.png` mantendo a identidade `#16A34A`: `assets/icon.png` (1024x1024 opaco), `assets/play-store-icon.png` (512x512 opaco), `assets/android-icon-foreground.png` (1024x1024), `assets/android-icon-monochrome.png` (1024x1024) e `assets/splash-icon.png` (1024x1024).
- Configurados `app.json` (`splash`, `android.versionCode: 1`, `adaptiveIcon` completo e `blockedPermissions` removendo `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE` e `WRITE_EXTERNAL_STORAGE`) e `eas.json` (`appVersionSource: "remote"`, `production` com `autoIncrement: true` e `buildType: "app-bundle"`), mantendo `com.daniel.contassimples` e usando EAS Build/CNG na nuvem.
- Criados `docs/politica-de-privacidade.html` (offline-first, LGPD, pronta para GitHub Pages com `dss.free.apps@gmail.com`) e `docs/PLAY_STORE_CHECKLIST.md` (comandos EAS, Data Safety e ficha da loja), além de `assets/play-store-feature-graphic.png` (1024x500 opaco).
- Validado: `app.json` e `eas.json` válidos, `npx tsc --noEmit` limpo e `npm test` (14/14). Verificado `npx eas-cli@latest whoami` (`Not logged in`). Pendente no lado do usuário: `eas login`/`init`/`build`, commit/push e ativação do GitHub Pages (`/docs`), captura de screenshots e envio na Play Console.

## 2026-12-03 — Build local de produção (.aab assinado via Gradle)
- Executado `npx expo prebuild --platform android --no-install` sincronizando os ícones em alta resolução, splash e `blockedPermissions` (`tools:node="remove"` no `AndroidManifest.xml`).
- Gerada keystore PKCS12 local fora do Git (`android/app/contassimples-upload.jks` + `android/keystore.properties`, com `keystore.properties` adicionado ao `.gitignore`) e configurado `android/app/build.gradle` (`signingConfigs.release`, `buildStagingDirectory file("D:/cs-cxx")`, `CMAKE_OBJECT_PATH_MAX=200`) e `android/gradle.properties` (`armeabi-v7a,arm64-v8a`).
- Compilado `android/app/build/outputs/bundle/release/app-release.aab` (`31,21 MB`) com `.\gradlew.bat bundleRelease` e validada a assinatura via `jarsigner -verify -certs` (`jar verified.`, `CN=Contas Simples`).
- Atualizado `docs/PLAY_STORE_CHECKLIST.md` com o fluxo local e alerta de backup da keystore. Pendente no lado do usuário: backup da keystore/senhas, push + ativação do GitHub Pages, screenshots e envio na Google Play Console.
