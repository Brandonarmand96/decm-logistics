import type { Express } from 'express'
import rateLimit from 'express-rate-limit'
import { z } from 'zod'
import { audit, db, nextReference } from './db.js'

/** Endpoints the website uses without a sign-in. Never return client names, costs, documents or staff notes here. */
export function publicRoutes(app: Express) {
  const limit = (max: number) => rateLimit({ windowMs: 15 * 60 * 1000, limit: max, standardHeaders: true, legacyHeaders: false, message: { error: 'Too many attempts. Please wait a few minutes and try again.' } })

  app.post('/api/public/quote-requests', limit(10), (req, res) => {
    const text = (max: number) => z.string().trim().max(max)
    const x = z.object({
      service: text(80).min(2), origin: text(120).min(2), destination: text(120).min(2),
      goods: text(1500).default(''), needed_by: text(60).default(''),
      name: text(120).min(2), phone: text(40).min(6), website: text(200).default(''),
    }).parse(req.body)
    // The hidden "website" field is only ever filled in by bots.
    if (x.website) return res.status(201).json({ reference: '' })
    const reference = nextReference('SR', 'service_requests')
    const r = db.prepare("INSERT INTO service_requests (reference,customer,contact_phone,needed_by,service,origin,destination,details,source) VALUES (?,?,?,?,?,?,?,?,'website')")
      .run(reference, x.name, x.phone, x.needed_by, x.service, x.origin, x.destination, x.goods)
    audit(undefined, 'create', 'service_request', r.lastInsertRowid, { source: 'website' })
    res.status(201).json({ reference })
  })

  app.get('/api/public/track/:reference', limit(60), (req, res) => {
    const job = db.prepare('SELECT id,reference,origin,destination,status,held,location,promise,client_note FROM jobs WHERE reference=? COLLATE NOCASE').get(String(req.params.reference).trim()) as any
    if (!job) return res.status(404).json({ error: 'No shipment with that number.' })
    const { id, ...shipment } = job
    const events = db.prepare('SELECT event_type,description,created_at FROM job_events WHERE job_id=? AND client_visible=1 ORDER BY created_at DESC,id DESC').all(id)
    res.json({ ...shipment, held: !!shipment.held, events })
  })
}
