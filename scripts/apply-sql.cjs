// One-off script: apply Supabase migrations + seed via pg (pooler connection).
// Usage: node scripts/apply-sql.cjs
const fs = require('fs')
const path = require('path')
const { Client } = require('pg')

const env = Object.fromEntries(
  fs.readFileSync(path.join(__dirname, '..', '.env'), 'utf8')
    .split('\n').filter((l) => l.includes('=') && !l.startsWith('#'))
    .map((l) => { const i = l.indexOf('='); return [l.slice(0, i).trim(), l.slice(i + 1).trim()] })
)

async function main() {
  const password = env.SUPABASE_DB_PASSWORD
  if (!password) throw new Error('SUPABASE_DB_PASSWORD missing in .env')
  const client = new Client({
    host: 'aws-1-ap-southeast-2.pooler.supabase.com',
    port: 6543,
    user: 'postgres.winzcbrlnqqntlneudfu',
    password,
    database: 'postgres',
    ssl: { rejectUnauthorized: false },
  })
  await client.connect()
  console.log('connected')

  for (const file of ['supabase/migrations/0001_init.sql', 'supabase/seed.sql']) {
    const sql = fs.readFileSync(path.join(__dirname, '..', file), 'utf8')
    console.log('running', file, `(${sql.length} chars)`)
    await client.query(sql)
    console.log('done', file)
  }

  const { rows } = await client.query('select count(*) from public.reports')
  console.log('reports table ok, rows:', rows[0].count)
  await client.end()
}

main().catch((e) => { console.error('FAILED:', e.message); process.exit(1) })
