import { beforeAll, describe, expect, it } from 'vitest'
import request from 'supertest'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'

const testDb = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'decm-test-')), 'test.sqlite')
for (const suffix of ['', '-shm', '-wal']) if (fs.existsSync(testDb + suffix)) fs.unlinkSync(testDb + suffix)
process.env.DB_PATH = testDb
process.env.NODE_ENV = 'test'
process.env.JWT_SECRET = 'test-secret'
process.env.UPLOAD_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'decm-uploads-'))

let app: any
let token = ''

beforeAll(async () => {
  app = (await import('./index.js')).default
  const response = await request(app).post('/api/auth/login').send({ email: 'admin@decmnexus.com', password: 'ChangeMe123!' })
  token = response.body.token
})

const as = (t: string) => ({
  get: (p: string) => request(app).get(p).set('Authorization', `Bearer ${t}`),
  post: (p: string) => request(app).post(p).set('Authorization', `Bearer ${t}`),
  patch: (p: string) => request(app).patch(p).set('Authorization', `Bearer ${t}`),
})

describe('DECM Nexus API', () => {
  it('reports healthy', async () => {
    const response = await request(app).get('/api/health')
    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
  })

  it('rejects protected records without a session', async () => {
    const response = await request(app).get('/api/jobs')
    expect(response.status).toBe(401)
  })

  it('authenticates the seeded administrator', async () => {
    expect(token).toBeTruthy()
  })

  it('creates and persists a service request', async () => {
    const created = await request(app).post('/api/requests').set('Authorization', `Bearer ${token}`).send({
      customer: 'API Test Customer', contact_email: 'test@example.com', service: 'Transport and distribution', origin: 'Lagos', destination: 'Abuja', details: 'Integration test record'
    })
    expect(created.status).toBe(201)
    expect(created.body.reference).toMatch(/^SR-/)
    const list = await request(app).get('/api/requests').set('Authorization', `Bearer ${token}`)
    expect(list.body.some((row:any) => row.customer === 'API Test Customer')).toBe(true)
  })

  it('validates malformed requests', async () => {
    const response = await request(app).post('/api/requests').set('Authorization', `Bearer ${token}`).send({ customer: 'x' })
    expect(response.status).toBe(400)
  })

  describe('website', () => {
    it('stores a quote request and rejects one without a phone number', async () => {
      const body = { service: 'Customs clearance', origin: 'Douala', destination: 'Yaoundé', name: 'Web Visitor', phone: '600000000' }
      const ok = await request(app).post('/api/public/quote-requests').send(body)
      expect(ok.status).toBe(201)
      const list = await as(token).get('/api/requests')
      expect(list.body.find((r: any) => r.reference === ok.body.reference)).toMatchObject({ customer: 'Web Visitor', source: 'website' })
      expect((await request(app).post('/api/public/quote-requests').send({ ...body, phone: '' })).status).toBe(400)
    })
    it('drops requests from bots', async () => {
      const r = await request(app).post('/api/public/quote-requests').send({ service: 'Customs clearance', origin: 'Douala', destination: 'Yaoundé', name: 'Spam Bot', phone: '600000000', website: 'x' })
      expect(r.body.reference).toBe('')
      expect((await as(token).get('/api/requests')).body.some((x: any) => x.customer === 'Spam Bot')).toBe(false)
    })
    it('tracks by reference without exposing private details', async () => {
      const r = await request(app).get('/api/public/track/dnx-2061')
      expect(r.status).toBe(200)
      expect(r.body.events.length).toBeGreaterThan(3)
      for (const key of ['client', 'value', 'cost', 'owner', 'next_step', 'id']) expect(r.body).not.toHaveProperty(key)
      expect((await request(app).get('/api/public/track/NOPE')).status).toBe(404)
    })
  })

  describe('client portal', () => {
    let client = ''
    beforeAll(async () => {
      client = (await request(app).post('/api/auth/login').send({ email: 'client@aster.example', password: 'ClientDemo123!' })).body.token
    })
    it('shows only the client\'s own records', async () => {
      const r = await as(client).get('/api/portal')
      expect(r.body.shipments.map((s: any) => s.reference)).toEqual(['DNX-2061'])
      expect(r.body.offers).toEqual([])
    })
    it('blocks clients from every staff list', async () => {
      for (const p of ['dashboard', 'requests', 'quotations', 'jobs', 'jobs/1', 'jobs/1/events', 'documents/job/1', 'suppliers', 'transporters', 'procurement', 'procurement/1/bids', 'expenses', 'invoices', 'reports/summary', 'reports/operations.pdf', 'audit', 'users'])
        expect((await as(client).get(`/api/${p}`)).status, p).toBe(403)
      expect((await as(client).patch('/api/quotations/1/status').send({ status: 'Approved' })).status).toBe(403)
    })
    it('serves documents to their owner only', async () => {
      const id = (await as(client).get('/api/portal')).body.shipments[0].documents[0].id
      expect((await as(client).get(`/api/documents/file/${id}`)).status).toBe(200)
      expect((await request(app).get(`/api/documents/file/${id}`)).status).toBe(401)
      await as(token).post('/api/users').send({ name: 'Other', email: 'other@example.com', password: 'OtherClient123', role: 'customer', organisation: 'Northstar Retail' })
      const other = (await request(app).post('/api/auth/login').send({ email: 'other@example.com', password: 'OtherClient123' })).body.token
      expect((await as(other).get(`/api/documents/file/${id}`)).status).toBe(404)
      expect((await as(other).post('/api/portal/decisions/1').send({ answer: 'approved' })).status).toBe(409)
      expect((await as(other).post('/api/portal/quotes/1').send({ answer: 'Approved' })).status).toBe(409)
    })
    it('records a decision and a quote approval once', async () => {
      expect((await as(client).post('/api/portal/decisions/1').send({ answer: 'approved' })).status).toBe(200)
      expect((await as(client).post('/api/portal/quotes/1').send({ answer: 'Approved' })).status).toBe(200)
      expect((await as(client).post('/api/portal/quotes/1').send({ answer: 'Rejected' })).status).toBe(409)
      const after = (await as(client).get('/api/portal')).body
      expect(after.quotes[0].status).toBe('Approved')
      expect(after.shipments[0].decisions[0].answer).toBe('approved')
    })
    it('lets a client choose one of the offers sent to them', async () => {
      await as(token).post('/api/users').send({ name: 'Helio', email: 'helio@example.com', password: 'HelioClient123', role: 'customer', organisation: 'helio schools ' })
      const helio = (await request(app).post('/api/auth/login').send({ email: 'helio@example.com', password: 'HelioClient123' })).body.token
      expect((await as(token).post('/api/procurement/1/send-offers')).body.sent).toBe(2)
      const offers = (await as(helio).get('/api/portal')).body.offers
      expect(offers).toHaveLength(2)
      expect((await as(helio).post(`/api/portal/offers/${offers[0].id}/choose`)).status).toBe(200)
      expect((await as(helio).post(`/api/portal/offers/${offers[1].id}/choose`)).status).toBe(409)
    })
  })

  describe('delivery sign-off', () => {
    const body = { expected: 24, counted: 24, receiver: 'Store manager', signature: 'data:image/png;base64,AAAA', signed_at: '2026-12-24T10:00:00.000Z', photos: ['data:image/jpeg;base64,AAAA'] }
    it('closes a delivered shipment once, and never one still on the road', async () => {
      const jobs = (await as(token).get('/api/jobs')).body
      const id = (ref: string) => jobs.find((j: any) => j.reference === ref).id
      expect((await as(token).post(`/api/jobs/${id('DNX-2061')}/sign-off`).send(body)).status).toBe(409)
      expect((await as(token).post(`/api/jobs/${id('DNX-2055')}/sign-off`).send(body)).status).toBe(201)
      expect((await as(token).post(`/api/jobs/${id('DNX-2055')}/sign-off`).send(body)).status).toBe(409)
      const detail = (await as(token).get(`/api/jobs/${id('DNX-2055')}`)).body
      expect(detail.job.status).toBe('Signed off')
      expect(detail.delivery.receiver).toBe('Store manager')
      expect(detail.documents[0].category).toBe('Delivery photo')
    })
    it('gives new shipments the next free number', async () => {
      const r = await as(token).post('/api/jobs').send({ client: 'New Client', service: 'Warehousing', origin: 'Douala', destination: 'Yaoundé' })
      expect(r.body.reference).toBe('DNX-2067')
    })
  })
})
