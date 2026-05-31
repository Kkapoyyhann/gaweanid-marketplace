/**
 * Generate a fully-idempotent consolidated SQL apply-script from all migrations.
 *
 * The cloud DB may be in a partial state, so every statement is made safe to
 * re-run:
 *   CREATE TYPE        -> wrapped in DO/EXCEPTION duplicate_object
 *   CREATE TABLE       -> CREATE TABLE IF NOT EXISTS
 *   CREATE INDEX       -> CREATE INDEX IF NOT EXISTS
 *   CREATE VIEW        -> CREATE OR REPLACE VIEW
 *   CREATE POLICY x..  -> prefixed with DROP POLICY IF EXISTS x ON <table>
 *   CREATE TRIGGER x.. -> prefixed with DROP TRIGGER IF EXISTS x ON <table>
 *   ALTER PUBLICATION ADD TABLE -> wrapped in DO/EXCEPTION duplicate_object
 *   CREATE OR REPLACE FUNCTION / GRANT / COMMENT / INSERT ON CONFLICT -> as-is
 *
 * Usage: node packages/db/scripts/gen-apply-script.mjs
 */
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const here = dirname(fileURLToPath(import.meta.url));
const migrationsDir = join(here, '..', 'supabase', 'migrations');
const outFile = join(here, '..', 'supabase', 'apply-pending.sql');

/** Split SQL into statements, respecting $$-dollar-quoted blocks, line
 *  comments, and single-quote strings (so semicolons inside don't split). */
function splitStatements(sql) {
  const stmts = [];
  let buf = '';
  let i = 0;
  let inDollar = false;
  let inLineComment = false;
  let inString = false;

  while (i < sql.length) {
    const ch = sql[i];
    const next2 = sql.slice(i, i + 2);

    if (inLineComment) {
      buf += ch;
      if (ch === '\n') inLineComment = false;
      i += 1;
      continue;
    }
    if (inString) {
      buf += ch;
      if (ch === "'") inString = false;
      i += 1;
      continue;
    }
    if (inDollar) {
      if (next2 === '$$') {
        buf += '$$';
        i += 2;
        inDollar = false;
        continue;
      }
      buf += ch;
      i += 1;
      continue;
    }
    // not in any special context
    if (next2 === '--') {
      inLineComment = true;
      buf += next2;
      i += 2;
      continue;
    }
    if (next2 === '$$') {
      inDollar = true;
      buf += '$$';
      i += 2;
      continue;
    }
    if (ch === "'") {
      inString = true;
      buf += ch;
      i += 1;
      continue;
    }
    if (ch === ';') {
      buf += ';';
      stmts.push(buf.trim());
      buf = '';
      i += 1;
      continue;
    }
    buf += ch;
    i += 1;
  }
  if (buf.trim()) stmts.push(buf.trim());
  return stmts;
}

/** Strip leading line comments to find the first SQL keyword line. */
function codeOf(stmt) {
  return stmt
    .split('\n')
    .filter((l) => !l.trim().startsWith('--'))
    .join('\n')
    .trim();
}

function transform(stmt) {
  const code = codeOf(stmt);
  const upper = code.toUpperCase();

  // CREATE TYPE ... -> guard against duplicate_object
  if (upper.startsWith('CREATE TYPE')) {
    return `DO $do$ BEGIN\n${stmt}\nEXCEPTION WHEN duplicate_object THEN NULL; END $do$;`;
  }

  // CREATE TABLE (not already IF NOT EXISTS)
  if (upper.startsWith('CREATE TABLE ') && !upper.startsWith('CREATE TABLE IF NOT EXISTS')) {
    return stmt.replace(/CREATE TABLE /i, 'CREATE TABLE IF NOT EXISTS ');
  }

  // CREATE INDEX (not already IF NOT EXISTS) — also UNIQUE INDEX
  if (/^CREATE (UNIQUE )?INDEX /i.test(code) && !/IF NOT EXISTS/i.test(code)) {
    return stmt.replace(/CREATE (UNIQUE )?INDEX /i, (m, u) => `CREATE ${u ?? ''}INDEX IF NOT EXISTS `);
  }

  // CREATE VIEW -> CREATE OR REPLACE VIEW
  if (upper.startsWith('CREATE VIEW ')) {
    return stmt.replace(/CREATE VIEW /i, 'CREATE OR REPLACE VIEW ');
  }

  // CREATE POLICY <name> ON <table> -> prepend DROP POLICY IF EXISTS
  if (upper.startsWith('CREATE POLICY')) {
    const m = code.match(/CREATE POLICY\s+("[^"]+"|[^\s]+)\s+ON\s+([^\s(]+)/i);
    if (m) {
      const name = m[1];
      const table = m[2];
      return `DROP POLICY IF EXISTS ${name} ON ${table};\n${stmt}`;
    }
  }

  // CREATE TRIGGER <name> ... ON <table> -> prepend DROP TRIGGER IF EXISTS
  if (upper.startsWith('CREATE TRIGGER')) {
    const nameM = code.match(/CREATE TRIGGER\s+([^\s]+)/i);
    const tableM = code.match(/\sON\s+([^\s(]+)/i);
    if (nameM && tableM) {
      return `DROP TRIGGER IF EXISTS ${nameM[1]} ON ${tableM[1]};\n${stmt}`;
    }
  }

  // ALTER PUBLICATION ... ADD TABLE -> guard against duplicate_object
  if (upper.startsWith('ALTER PUBLICATION') && upper.includes('ADD TABLE')) {
    return `DO $do$ BEGIN\n${stmt}\nEXCEPTION WHEN duplicate_object THEN NULL; END $do$;`;
  }

  return stmt;
}

const files = readdirSync(migrationsDir)
  .filter((f) => f.endsWith('.sql'))
  .sort();

let out =
  '-- ============================================================================\n' +
  '-- GaweanID — CONSOLIDATED IDEMPOTENT apply-script (auto-generated)\n' +
  '-- Safe to run once in the Supabase SQL Editor over a partially-applied DB.\n' +
  '-- Regenerate with: node packages/db/scripts/gen-apply-script.mjs\n' +
  '-- ============================================================================\n\n';

for (const file of files) {
  const raw = readFileSync(join(migrationsDir, file), 'utf8');
  const stmts = splitStatements(raw).filter((s) => s.replace(/--.*$/gm, '').trim().length > 0);
  out += `\n-- ============================ ${file} ============================\n`;
  for (const stmt of stmts) {
    out += transform(stmt) + '\n\n';
  }
}

writeFileSync(outFile, out, 'utf8');
console.warn(`Wrote ${outFile} from ${files.length} migrations.`);
