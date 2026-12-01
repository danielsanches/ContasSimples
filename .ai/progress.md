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
