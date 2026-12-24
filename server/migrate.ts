import type Database from 'better-sqlite3'

export const STAGES = ['Agreed', 'Documents', 'Customs', 'On the road', 'Delivered', 'Signed off'] as const

/** Adds what the 2026 redesign needs to a database created by an earlier version. Safe to run on every start. */
export function migrate(db: Database.Database) {
  const add = (table: string, column: string, definition: string) => {
    const columns = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]
    if (!columns.some((c) => c.name === column)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
  }
  db.transaction(() => {
    add('jobs', 'goods', "TEXT NOT NULL DEFAULT ''")
    add('jobs', 'location', "TEXT NOT NULL DEFAULT ''")
    add('jobs', 'held', 'INTEGER NOT NULL DEFAULT 0')
    add('jobs', 'waiting_for', "TEXT NOT NULL DEFAULT ''")
    add('jobs', 'next_step', "TEXT NOT NULL DEFAULT ''")
    add('jobs', 'client_note', "TEXT NOT NULL DEFAULT ''")
    add('jobs', 'reminded_at', 'TEXT')
    add('job_events', 'client_visible', 'INTEGER NOT NULL DEFAULT 0')
    add('service_requests', 'contact_phone', "TEXT NOT NULL DEFAULT ''")
    add('service_requests', 'needed_by', "TEXT NOT NULL DEFAULT ''")
    add('service_requests', 'source', "TEXT NOT NULL DEFAULT 'staff'")
    add('bids', 'inspection', "TEXT NOT NULL DEFAULT 'Not inspected'")
    db.exec(`
      CREATE TABLE IF NOT EXISTS job_costs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        label TEXT NOT NULL,
        quoted REAL NOT NULL DEFAULT 0,
        forecast REAL NOT NULL DEFAULT 0,
        final INTEGER NOT NULL DEFAULT 0
      );
      CREATE TABLE IF NOT EXISTS decisions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
        question TEXT NOT NULL,
        detail TEXT NOT NULL DEFAULT '',
        amount REAL NOT NULL DEFAULT 0,
        answer TEXT CHECK(answer IN ('approved','declined')),
        answered_by INTEGER,
        answered_at TEXT,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
      CREATE TABLE IF NOT EXISTS deliveries (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        job_id INTEGER NOT NULL UNIQUE REFERENCES jobs(id) ON DELETE CASCADE,
        expected INTEGER NOT NULL,
        counted INTEGER NOT NULL,
        damage TEXT NOT NULL DEFAULT '',
        receiver TEXT NOT NULL,
        place TEXT NOT NULL DEFAULT '',
        latitude REAL,
        longitude REAL,
        signature TEXT NOT NULL,
        signed_at TEXT NOT NULL,
        recorded_by INTEGER,
        created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
      );
    `)
    // Earlier versions used five transport statuses. Keep the old wording in the history.
    const legacy: Record<string, [string, number]> = {
      'Awaiting pickup': ['Agreed', 0],
      'In transit': ['On the road', 0],
      'At checkpoint': ['On the road', 0],
      Exception: ['On the road', 1],
    }
    for (const [old, [stage, held]] of Object.entries(legacy)) {
      const rows = db.prepare('SELECT id FROM jobs WHERE status=?').all(old) as { id: number }[]
      for (const row of rows) {
        db.prepare('UPDATE jobs SET status=?, held=? WHERE id=?').run(stage, held, row.id)
        db.prepare("INSERT INTO job_events (job_id,event_type,description) VALUES (?,'Status',?)")
          .run(row.id, `Stage renamed from ${old} to ${stage}`)
      }
    }
  })()
}
