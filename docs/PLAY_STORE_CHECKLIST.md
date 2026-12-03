# Checklist de Publicação na Google Play Store — Contas Simples

Este guia reúne os comandos, textos prontos e itens manuais necessários para publicar o aplicativo **Contas Simples** (`com.daniel.contassimples`) na Google Play Console usando **EAS Build**.

> **Nota sobre o projeto Android:** a pasta `android/` local está listada no `.gitignore` (com `splits.abi.enable = true` e `signingConfigs.debug` para testes de APK local). O EAS Build na nuvem gera o projeto nativo do zero via **CNG (Continuous Native Generation)** a partir de `app.json` e `eas.json`, produzindo um `.aab` limpo de produção sem ser afetado pela pasta `android/` local.

---

## 1. Gerar o `.aab` assinado via EAS Build

Execute os comandos abaixo no diretório `d:\Git-Daniel\ContasSimples` em um terminal com acesso à internet e conectado à sua conta Expo:

```bash
# 1. Fazer login na conta Expo
npx eas-cli@latest login

# 2. Vincular o projeto ao EAS (gera o extra.eas.projectId no app.json na primeira vez)
npx eas-cli@latest init

# 3. Gerar o Android App Bundle (.aab) de produção assinado pela Expo
npx eas-cli@latest build --platform android --profile production
```

O que o EAS faz automaticamente com a configuração atual de `eas.json`:
- Gerencia e armazena a **upload keystore** de produção com segurança na nuvem Expo.
- Incrementa o `android.versionCode` remotamente a cada novo build (`appVersionSource: "remote"` + `autoIncrement: true`).
- Compila em formato **`app-bundle` (`.aab`)**, exigido pela Google Play Store.
- Ao finalizar, disponibiliza o link para download do `.aab` (ou você pode enviá-lo posteriormente com `npx eas-cli@latest submit --platform android` após configurar a service account).

---

## 2. Publicar a Política de Privacidade no GitHub Pages

A página [politica-de-privacidade.html](./politica-de-privacidade.html) já está pronta para hospedagem estática no GitHub Pages:

1. Abra [docs/politica-de-privacidade.html](./politica-de-privacidade.html) e substitua **`[SEU_EMAIL_DE_CONTATO]`** pelo seu e-mail real de suporte (e remova o bloco `<div class="notice">...</div>` de aviso).
2. Envie as alterações para a branch `main` do repositório no GitHub.
3. No GitHub: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `/docs` → Save**.
4. Aguarde a publicação e copie a URL resultante (ex.: `https://<seu-usuario>.github.io/<repositorio>/politica-de-privacidade.html`).
5. Informe essa URL no campo **Política de privacidade** na Google Play Console.

---

## 3. Textos Prontos para a Ficha da Loja (pt-BR)

- **Nome do app:** `Contas Simples`
- **Descrição curta (76/80 caracteres):**
  ```text
  Controle financeiro pessoal offline: contas, cartões, faturas e relatórios.
  ```
- **Descrição completa:**
  ```text
  Organize suas finanças pessoais de forma simples, rápida e 100% offline.

  O Contas Simples armazena todos os seus dados diretamente no seu celular, sem precisar criar conta, sem anúncios e sem depender de internet.

  Principais recursos:
  • Contas e saldos: acompanhe suas contas bancárias e carteira em um só lugar.
  • Cartões de crédito: controle compras parceladas, fechamento, vencimento e pagamento de faturas.
  • Lançamentos flexíveis: registre receitas e despesas avulsas, parceladas ou fixas mensais, com deslize rápido para marcar como pago, editar ou excluir.
  • Relatórios claros: visualize gráficos por categoria e subcategoria, evolução mensal/semanal/diária e alterne entre visão por data da compra ou por fatura.
  • Segurança com biometria: proteja o acesso ao app com impressão digital, reconhecimento facial ou PIN do aparelho.
  • Backup sob seu controle: exporte e restaure seus dados em JSON ou configure backup automático semanal na pasta do dispositivo de sua preferência.
  • Tema claro, escuro ou automático conforme o sistema.
  ```

---

## 4. Segurança dos Dados (Data Safety)

Como o aplicativo funciona inteiramente offline em SQLite local e não envia dados para servidores externos:

- **O app coleta ou compartilha algum dos tipos de dados de usuário obrigatórios?**
  - **Não** (o app não coleta nem compartilha dados do usuário com o desenvolvedor ou terceiros).
- **Explicação de apoio (caso precise documentar na revisão):**
  - Os dados financeiros e o perfil opcional (nome e e-mail) são gravados exclusivamente no armazenamento local (SQLite) do dispositivo.
  - A biometria é processada apenas pelo sistema operacional Android (`expo-local-authentication`).
  - Backups em JSON são salvos/compartilhados somente quando iniciados ou autorizados pelo próprio usuário via Storage Access Framework (SAF).
  - Nota: as permissões herdadas `SYSTEM_ALERT_WINDOW`, `READ_EXTERNAL_STORAGE` e `WRITE_EXTERNAL_STORAGE` já foram bloqueadas em `app.json` (`android.blockedPermissions`) para manter o manifesto enxuto na Play Store.

---

## 5. Checklist de Itens Manuais na Google Play Console

Antes de enviar para revisão na Play Console, confira os seguintes itens:

- [ ] **Ícone do app (512 × 512 px, PNG sem transparência):** usar o arquivo pronto [`assets/play-store-icon.png`](../assets/play-store-icon.png).
- [ ] **Gráfico de recurso / Feature Graphic (1024 × 500 px, PNG ou JPEG):** criar arte promocional com fundo `#16A34A`, ícone e título *Contas Simples*.
- [ ] **Capturas de tela (Screenshots):** tirar no mínimo **2 capturas de tela de celular** (recomendado 4 a 8 telas: Início, Lançamentos, Cartões/Fatura, Relatórios).
- [ ] **Classificação indicativa (Questionário IARC):** preencher informando ausência de conteúdo impróprio, compras ou interações entre usuários (tendência: classificação **Livre**).
- [ ] **Público-alvo:** selecionar faixa etária adequada (ex.: **18 anos ou mais**, ou 13+ se aplicável — evite marcar público infantil se o app não for desenhado especificamente para crianças, evitando exigências adicionais de Política de Famílias).
- [ ] **Declaração de Apps de Finanças:** informar que o aplicativo é exclusivamente para controle financeiro pessoal offline (não oferece empréstimos, investimentos, bancos digitais nem transações financeiras reais).
- [ ] **Acesso ao app (App Access):** informar que todas as funcionalidades estão disponíveis sem necessidade de login/credenciais de teste.
- [ ] **Anúncios:** marcar **Não, meu app não contém anúncios**.
- [ ] **Contas pessoais novas na Play Console (se aplicável):** contas de desenvolvedor pessoais criadas após novembro de 2023 exigem concluir um **teste fechado com pelo menos 12 testadores inscritos continuamente por 14 dias** antes de liberar o envio para Produção.
