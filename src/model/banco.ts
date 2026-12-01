import { SqliteDb } from './db';
import { TipoCategoria, parseDataIso, separarParcela } from './types';

export const NOMES_CATEGORIAS_PADRAO = new Set([
  'Alimentação',
  'Assinaturas e serviços',
  'Bares e restaurantes',
  'Carro',
  'Casa',
  'Educação',
  'Saúde',
  'Salário',
  'Outras receitas',
]);

export const VERSAO_BANCO = 5;

export async function inicializarBanco(
  db: SqliteDb,
  nomePadrao = 'Usuário',
): Promise<void> {
  const row = await db.getFirst<{ user_version: number }>('PRAGMA user_version');
  const atual = row?.user_version ?? 0;

  if (atual === 0) {
    await criarEsquema(db);
    await semearPadrao(db, nomePadrao);
    await db.exec(`PRAGMA user_version = ${VERSAO_BANCO}`);
  } else if (atual < VERSAO_BANCO) {
    await migrarBanco(db, atual);
    await db.exec(`PRAGMA user_version = ${VERSAO_BANCO}`);
  }
}

export async function criarEsquema(db: SqliteDb): Promise<void> {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS preferencias (
      chave TEXT PRIMARY KEY,
      valor TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS recorrencias_excluidas (
      serie INTEGER NOT NULL,
      mes TEXT NOT NULL,
      proximos INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS usuario (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      nome_exibicao TEXT NOT NULL,
      email TEXT NOT NULL DEFAULT ''
    );
    CREATE TABLE IF NOT EXISTS contas (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      saldo_inicial INTEGER NOT NULL DEFAULT 0,
      arquivada INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS cartoes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      cor TEXT NOT NULL DEFAULT '#f97316',
      arquivado INTEGER NOT NULL DEFAULT 0,
      dia_fechamento INTEGER,
      dia_vencimento INTEGER
    );
    CREATE TABLE IF NOT EXISTS categorias (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      nome TEXT NOT NULL,
      tipo INTEGER NOT NULL,
      icone TEXT NOT NULL DEFAULT 'bi-tag',
      cor TEXT NOT NULL DEFAULT '#6366f1',
      pai_id INTEGER,
      arquivada INTEGER NOT NULL DEFAULT 0,
      eh_padrao INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS lancamentos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      descricao TEXT NOT NULL,
      valor INTEGER NOT NULL,
      data TEXT NOT NULL,
      tipo INTEGER NOT NULL,
      conta_id INTEGER,
      cartao_id INTEGER,
      categoria_id INTEGER,
      observacao TEXT,
      confirmado INTEGER NOT NULL DEFAULT 1,
      despesa_fixa INTEGER NOT NULL DEFAULT 0,
      parcelas INTEGER,
      fatura TEXT,
      parcela INTEGER,
      serie INTEGER
    );
    CREATE INDEX IF NOT EXISTS ix_lanc_data ON lancamentos(data);
    CREATE INDEX IF NOT EXISTS ix_lanc_serie ON lancamentos(serie);
  `);
}

export async function migrarBanco(db: SqliteDb, anterior: number): Promise<void> {
  if (anterior < 2) {
    await db.exec(`
      CREATE TABLE IF NOT EXISTS preferencias (
        chave TEXT PRIMARY KEY,
        valor TEXT NOT NULL
      )
    `);
  }
  if (anterior < 3) {
    await db.run('DELETE FROM lancamentos WHERE tipo = 3');
  }
  if (anterior < 4) {
    await db.exec('ALTER TABLE cartoes ADD COLUMN dia_fechamento INTEGER');
    await db.exec('ALTER TABLE cartoes ADD COLUMN dia_vencimento INTEGER');
    await db.exec('ALTER TABLE lancamentos ADD COLUMN fatura TEXT');
  }
  if (anterior < 5) {
    await db.exec('ALTER TABLE lancamentos ADD COLUMN parcela INTEGER');
    await db.exec('ALTER TABLE lancamentos ADD COLUMN serie INTEGER');
    await db.exec(`
      CREATE TABLE IF NOT EXISTS recorrencias_excluidas (
        serie INTEGER NOT NULL,
        mes TEXT NOT NULL,
        proximos INTEGER NOT NULL DEFAULT 0
      )
    `);
    await db.exec('CREATE INDEX IF NOT EXISTS ix_lanc_serie ON lancamentos(serie)');
    await atribuirSeries(db);
  }
}

export async function atribuirSeries(db: SqliteDb): Promise<void> {
  const linhas = await db.getAll<{
    id: number;
    tipo: number;
    conta_id: number | null;
    cartao_id: number | null;
    categoria_id: number | null;
    descricao: string;
    despesa_fixa: number;
    parcelas: number | null;
    data: string;
  }>(
    `SELECT id, tipo, conta_id, cartao_id, categoria_id, descricao, despesa_fixa, parcelas, data
     FROM lancamentos
     WHERE serie IS NULL AND (despesa_fixa = 1 OR parcelas > 1)
     ORDER BY data, id`,
  );
  if (linhas.length === 0) return;

  const maxRow = await db.getFirst<{ m: number }>(
    'SELECT COALESCE(MAX(serie), 0) AS m FROM lancamentos',
  );
  let proxima = (maxRow?.m ?? 0) + 1;
  const series = new Map<string, number>();

  for (const r of linhas) {
    const origem = `${r.tipo}|${r.conta_id}|${r.cartao_id}|${r.categoria_id}`;
    let descricao = r.descricao;
    let parcela: number | null = null;
    let chave: string;

    if (r.despesa_fixa === 1) {
      chave = `f|${origem}|${descricao.trim().toLowerCase()}`;
    } else {
      const total = r.parcelas!;
      const sep = separarParcela(descricao, total);
      descricao = sep.descricao;
      parcela = sep.parcela;
      if (parcela == null) continue;
      const data = parseDataIso(r.data);
      const inicio = data.getFullYear() * 12 + (data.getMonth() + 1) - parcela;
      chave = `p|${origem}|${descricao.toLowerCase()}|${total}|${inicio}`;
    }

    let serie = series.get(chave);
    if (serie == null) {
      serie = proxima++;
      series.set(chave, serie);
    }

    await db.run(
      'UPDATE lancamentos SET serie = ?, parcela = ?, descricao = ? WHERE id = ?',
      [serie, parcela, descricao, r.id],
    );
  }
}

export async function semearPadrao(db: SqliteDb, nome: string): Promise<void> {
  await db.run(
    'INSERT INTO usuario (id, nome_exibicao, email) VALUES (1, ?, ?)',
    [nome, ''],
  );
  await db.run(
    'INSERT INTO contas (nome, saldo_inicial, arquivada) VALUES (?, 0, 0)',
    [nome],
  );

  const despesas: [string, string, string][] = [
    ['Alimentação', 'bi-egg-fried', '#ec4899'],
    ['Assinaturas e serviços', 'bi-credit-card', '#8b5cf6'],
    ['Bares e restaurantes', 'bi-cup-straw', '#1e40af'],
    ['Carro', 'bi-car-front', '#f97316'],
    ['Casa', 'bi-house', '#6366f1'],
    ['Educação', 'bi-mortarboard', '#7c3aed'],
    ['Saúde', 'bi-heart-pulse', '#ef4444'],
  ];

  for (const [nomeCat, icone, cor] of despesas) {
    await db.run(
      `INSERT INTO categorias (nome, tipo, icone, cor, pai_id, arquivada, eh_padrao)
       VALUES (?, ?, ?, ?, NULL, 0, 1)`,
      [nomeCat, TipoCategoria.Despesa, icone, cor],
    );
  }

  await db.run(
    `INSERT INTO categorias (nome, tipo, icone, cor, pai_id, arquivada, eh_padrao)
     VALUES (?, ?, ?, ?, NULL, 0, 1)`,
    ['Salário', TipoCategoria.Receita, 'bi-star', '#14b8a6'],
  );
  await db.run(
    `INSERT INTO categorias (nome, tipo, icone, cor, pai_id, arquivada, eh_padrao)
     VALUES (?, ?, ?, ?, NULL, 0, 1)`,
    ['Outras receitas', TipoCategoria.Receita, 'bi-chat-dots', '#14b8a6'],
  );
}
