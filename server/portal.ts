import type { Express, Request, RequestHandler } from 'express'
import { z } from 'zod'
import { audit, db } from './db.js'

/** Client portal. Every query is limited to the signed-in client's own organisation. */
export function portalRoutes(app: Express, auth: RequestHandler) {
  const client: RequestHandler = (req, res, next) =>
    req.user?.role === 'customer' && req.user.organisation?.trim() ? next() : void res.status(403).json({ error: 'This page is for client accounts.' })
  const org = (req: Request) => req.user!.organisation.trim()
  const mine = 'trim(client)=? COLLATE NOCASE'

  app.get('/api/portal', auth, client, (req, res) => {
    const shipments = (db.prepare(`SELECT id,reference,goods,service,origin,destination,status,held,location,promise,owner,client_note,reminded_at FROM jobs WHERE ${mine} ORDER BY status='Signed off', (held=1 OR EXISTS (SELECT 1 FROM decisions d WHERE d.job_id=jobs.id AND d.answer IS NULL)) DESC, id DESC`).all(org(req)) as any[]).map((job) => {
      const rows = (sql: string) => db.prepare(sql).all(job.id)
      return {
        ...job,
        held: !!job.held,
        events: rows('SELECT id,event_type,description,created_at FROM job_events WHERE job_id=? AND client_visible=1 ORDER BY created_at DESC,id DESC'),
        costs: rows('SELECT id,label,quoted,forecast,final FROM job_costs WHERE job_id=? ORDER BY id'),
        decisions: rows('SELECT id,question,detail,amount,answer FROM decisions WHERE job_id=? ORDER BY id'),
        documents: rows("SELECT id,category,original_name,created_at FROM documents WHERE entity_type='job' AND entity_id=? AND category<>'Incident evidence' ORDER BY id"),
        delivery: rows('SELECT expected,counted,damage,receiver,place,signature,signed_at FROM deliveries WHERE job_id=?')[0] || null,
      }
    })
    const quotes = db.prepare("SELECT q.id,q.reference,q.amount,q.currency,q.status,q.valid_until,r.service,r.details FROM quotations q JOIN service_requests r ON r.id=q.request_id WHERE trim(r.customer)=? COLLATE NOCASE AND q.status<>'Draft' ORDER BY q.id DESC").all(org(req))
    const invoices = db.prepare(`SELECT i.id,i.reference,i.amount,i.currency,i.due_date,i.status,j.reference job_reference FROM invoices i LEFT JOIN jobs j ON j.id=i.job_id WHERE trim(i.client)=? COLLATE NOCASE AND i.status<>'Draft' ORDER BY i.id DESC`).all(org(req))
    const offers = db.prepare("SELECT b.id,b.amount,b.lead_days,b.notes,b.status,p.id procurement_id,p.requirement FROM bids b JOIN procurement_requests p ON p.id=b.procurement_id WHERE trim(p.client)=? COLLATE NOCASE AND b.status IN ('Sent to client','Chosen','Not chosen') ORDER BY p.id DESC,b.amount").all(org(req))
    res.json({ shipments, quotes, invoices, offers })
  })

  app.post('/api/portal/quotes/:id', auth, client, (req, res) => {
    const { answer } = z.object({ answer: z.enum(['Approved', 'Rejected']) }).parse(req.body)
    const today = new Date().toISOString().slice(0, 10)
    const r = db.prepare("UPDATE quotations SET status=? WHERE id=? AND status='Sent' AND (valid_until IS NULL OR valid_until='' OR valid_until>=?) AND request_id IN (SELECT id FROM service_requests WHERE trim(customer)=? COLLATE NOCASE)").run(answer, req.params.id, today, org(req))
    if (!r.changes) return res.status(409).json({ error: 'This quote is no longer open. Please call your coordinator.' })
    if (answer === 'Approved') db.prepare("UPDATE service_requests SET status='Approved' WHERE id=(SELECT request_id FROM quotations WHERE id=?)").run(req.params.id)
    audit(req.user!.id, 'client_answer', 'quotation', Number(req.params.id), { answer })
    res.json({ ok: true })
  })

  app.post('/api/portal/decisions/:id', auth, client, (req, res) => {
    const { answer } = z.object({ answer: z.enum(['approved', 'declined']) }).parse(req.body)
    const d = db.prepare(`SELECT d.* FROM decisions d JOIN jobs j ON j.id=d.job_id WHERE d.id=? AND trim(j.client)=? COLLATE NOCASE AND j.status NOT IN ('Delivered','Signed off')`).get(req.params.id, org(req)) as any
    if (!d) return res.status(409).json({ error: 'This question is no longer open. Please call your coordinator.' })
    db.prepare('UPDATE decisions SET answer=?,answered_by=?,answered_at=CURRENT_TIMESTAMP WHERE id=?').run(answer, req.user!.id, d.id)
    audit(req.user!.id, 'client_answer', 'decision', d.id, { answer })
    res.json({ ok: true })
  })

  app.post('/api/portal/offers/:id/choose', auth, client, (req, res) => {
    const bid = db.prepare("SELECT b.* FROM bids b JOIN procurement_requests p ON p.id=b.procurement_id WHERE b.id=? AND b.status='Sent to client' AND trim(p.client)=? COLLATE NOCASE").get(req.params.id, org(req)) as any
    if (!bid) return res.status(409).json({ error: 'This offer is no longer open. Please call your coordinator.' })
    db.transaction(() => {
      db.prepare("UPDATE bids SET status='Not chosen' WHERE procurement_id=? AND status='Sent to client'").run(bid.procurement_id)
      db.prepare("UPDATE bids SET status='Chosen' WHERE id=?").run(bid.id)
      db.prepare("UPDATE procurement_requests SET stage='Supplier awarded' WHERE id=?").run(bid.procurement_id)
    })()
    audit(req.user!.id, 'client_answer', 'bid', bid.id)
    res.json({ ok: true })
  })
}
