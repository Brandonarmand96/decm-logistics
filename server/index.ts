import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import rateLimit from 'express-rate-limit'
import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import multer from 'multer'
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { z } from 'zod'
import { audit, db, nextReference, uploadDir } from './db.js'
import { STAGES } from './migrate.js'
import { portalRoutes } from './portal.js'
import { publicRoutes } from './public.js'

const app = express()
const port = Number(process.env.PORT || 4174)
const host = process.env.HOST || '0.0.0.0'
const secret = process.env.JWT_SECRET || 'decm-local-development-secret-change-in-production'

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }))
app.use(cors({ origin: process.env.CLIENT_ORIGIN || 'http://127.0.0.1:4173' }))
app.set('trust proxy', process.env.NODE_ENV === 'production' ? 1 : false)
app.use(express.json({ limit: '4mb' }))
app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 40, standardHeaders: true, legacyHeaders: false }))

export type AuthUser = { id:number; email:string; role:string; name:string; organisation:string }
declare global { namespace Express { interface Request { user?: AuthUser } } }

const sameClient=(a?:string,b?:string)=>!!a&&!!b&&a.trim().toLowerCase()===b.trim().toLowerCase()
function auth(req:express.Request,res:express.Response,next:express.NextFunction) {
  const token = req.headers.authorization?.replace('Bearer ','')
  if (!token) return res.status(401).json({error:'Sign in is required.'})
  try { req.user = jwt.verify(token, secret) as AuthUser; next() } catch { return res.status(401).json({error:'Your session has expired. Please sign in again.'}) }
}
const roles = (...allowed:string[]) => (req:express.Request,res:express.Response,next:express.NextFunction) => allowed.includes(req.user?.role || '') ? next() : res.status(403).json({error:'Your role does not allow this action.'})
const staff = roles('admin','operations','procurement','finance')
const safe = (fn:express.RequestHandler):express.RequestHandler => async (req,res,next) => { try { await fn(req,res,next) } catch (e) { next(e) } }

app.get('/api/health', (_req,res) => res.json({status:'ok', time:new Date().toISOString()}))
app.post('/api/auth/login', safe(async (req,res) => {
  const input = z.object({email:z.string().email(),password:z.string().min(8)}).parse(req.body)
  const user = db.prepare('SELECT * FROM users WHERE email=? AND active=1').get(input.email.toLowerCase()) as any
  if (!user || !bcrypt.compareSync(input.password,user.password_hash)) return res.status(401).json({error:'Email or password is incorrect.'})
  const profile = {id:user.id,name:user.name,email:user.email,role:user.role,organisation:user.organisation}
  const token = jwt.sign(profile,secret,{expiresIn:'8h'})
  audit(user.id,'login','session',undefined)
  res.json({token,user:profile})
}))
app.get('/api/me', auth, (req,res) => res.json(req.user))
app.post('/api/auth/change-password',auth,safe(async(req,res)=>{const x=z.object({current_password:z.string().min(8),new_password:z.string().min(12).regex(/[A-Z]/).regex(/[a-z]/).regex(/[0-9]/)}).parse(req.body);const user=db.prepare('SELECT password_hash FROM users WHERE id=?').get(req.user!.id) as any;if(!bcrypt.compareSync(x.current_password,user.password_hash))return res.status(400).json({error:'The current password is incorrect.'});db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(x.new_password,12),req.user!.id);audit(req.user!.id,'change_password','user',req.user!.id);res.json({ok:true})}))
app.post('/api/users',auth,roles('admin'),safe(async(req,res)=>{const x=z.object({name:z.string().min(2),email:z.string().email(),password:z.string().min(12),role:z.enum(['admin','operations','procurement','finance','customer']),organisation:z.string().min(2).default('DECM Nexus')}).parse(req.body);const r=db.prepare('INSERT INTO users (name,email,password_hash,role,organisation) VALUES (?,?,?,?,?)').run(x.name,x.email.toLowerCase(),bcrypt.hashSync(x.password,12),x.role,x.organisation);audit(req.user!.id,'create','user',r.lastInsertRowid,{email:x.email,role:x.role});res.status(201).json({id:Number(r.lastInsertRowid)})}))

app.get('/api/dashboard', auth,staff, safe(async (_req,res) => {
  const jobs = db.prepare('SELECT * FROM jobs ORDER BY id DESC').all()
  const openRequests = (db.prepare("SELECT COUNT(*) count FROM service_requests WHERE status NOT IN ('Converted','Cancelled')").get() as any).count
  const pendingInvoices = (db.prepare("SELECT COALESCE(SUM(amount),0) total FROM invoices WHERE status NOT IN ('Paid','Cancelled')").get() as any).total
  const actions = db.prepare("SELECT * FROM jobs WHERE held=1 OR status='Delivered' OR waiting_for='Us' ORDER BY held DESC, status='Delivered' DESC, id DESC LIMIT 3").all()
  res.json({jobs,openRequests,pendingInvoices,actions})
}))

const requestSchema = z.object({customer:z.string().min(2).max(120),contact_email:z.string().email().or(z.literal('')).optional(),contact_phone:z.string().max(40).optional(),needed_by:z.string().max(60).optional(),service:z.string().min(2),origin:z.string().min(2),destination:z.string().min(2),details:z.string().max(2000).optional()})
app.get('/api/requests',auth,staff,safe(async (_req,res)=>res.json(db.prepare('SELECT * FROM service_requests ORDER BY id DESC').all())))
app.post('/api/requests',auth,staff,safe(async (req,res)=>{
  const x=requestSchema.parse(req.body); const reference=nextReference('SR','service_requests')
  const result=db.prepare('INSERT INTO service_requests (reference,customer,contact_email,contact_phone,needed_by,service,origin,destination,details,created_by) VALUES (?,?,?,?,?,?,?,?,?,?)').run(reference,x.customer,x.contact_email||'',x.contact_phone||'',x.needed_by||'',x.service,x.origin,x.destination,x.details||'',req.user!.id)
  audit(req.user!.id,'create','service_request',result.lastInsertRowid,x); res.status(201).json(db.prepare('SELECT * FROM service_requests WHERE id=?').get(result.lastInsertRowid))
}))
app.patch('/api/requests/:id/status',auth,roles('admin','operations'),safe(async(req,res)=>{
  const status=z.enum(['New','Quoted','Approved','Converted','Cancelled']).parse(req.body.status)
  db.prepare('UPDATE service_requests SET status=? WHERE id=?').run(status,req.params.id); audit(req.user!.id,'status','service_request',Number(req.params.id),{status}); res.json({ok:true})
}))

app.get('/api/quotations',auth,staff,safe(async(_req,res)=>res.json(db.prepare('SELECT q.*,r.customer,r.service FROM quotations q JOIN service_requests r ON r.id=q.request_id ORDER BY q.id DESC').all())))
app.post('/api/quotations',auth,roles('admin','operations','finance'),safe(async(req,res)=>{
  const x=z.object({request_id:z.coerce.number().int().positive(),amount:z.coerce.number().nonnegative(),valid_until:z.string().optional(),notes:z.string().max(1000).optional()}).parse(req.body)
  const reference=nextReference('QT','quotations'); const result=db.prepare('INSERT INTO quotations (reference,request_id,amount,valid_until,notes) VALUES (?,?,?,?,?)').run(reference,x.request_id,x.amount,x.valid_until||null,x.notes||'')
  db.prepare("UPDATE service_requests SET status='Quoted' WHERE id=?").run(x.request_id); audit(req.user!.id,'create','quotation',result.lastInsertRowid,x); res.status(201).json({id:Number(result.lastInsertRowid),reference})
}))
app.patch('/api/quotations/:id/status',auth,roles('admin','operations','finance'),safe(async(req,res)=>{const status=z.enum(['Draft','Sent','Approved','Rejected','Expired']).parse(req.body.status); db.prepare('UPDATE quotations SET status=? WHERE id=?').run(status,req.params.id); audit(req.user!.id,'status','quotation',Number(req.params.id),{status}); res.json({ok:true})}))

app.get('/api/jobs',auth,staff,safe(async(_req,res)=>res.json(db.prepare('SELECT * FROM jobs ORDER BY id DESC').all())))
app.post('/api/jobs',auth,roles('admin','operations'),safe(async(req,res)=>{
  const x=z.object({request_id:z.coerce.number().optional(),client:z.string().min(2),goods:z.string().max(200).default(''),service:z.string().min(2),origin:z.string().min(2),destination:z.string().min(2),owner:z.string().optional(),promise:z.string().optional(),value:z.coerce.number().nonnegative().default(0)}).parse(req.body)
  const reference=nextReference('DNX','jobs'); const r=db.prepare('INSERT INTO jobs (reference,request_id,client,goods,service,origin,destination,owner,promise,value) VALUES (?,?,?,?,?,?,?,?,?,?)').run(reference,x.request_id||null,x.client.trim(),x.goods,x.service,x.origin,x.destination,x.owner||'Unassigned',x.promise||'Scheduling',x.value)
  if(x.request_id) db.prepare("UPDATE service_requests SET status='Converted' WHERE id=?").run(x.request_id)
  audit(req.user!.id,'create','job',r.lastInsertRowid,x); res.status(201).json(db.prepare('SELECT * FROM jobs WHERE id=?').get(r.lastInsertRowid))
}))
app.patch('/api/jobs/:id',auth,roles('admin','operations'),safe(async(req,res)=>{
  const x=z.object({status:z.enum(STAGES.slice(0,5) as [string,...string[]]).optional(),held:z.boolean().transform(Number).optional(),waiting_for:z.enum(['','Client','Us','Driver','Receiver','Customs','Supplier']).optional(),next_step:z.string().max(500).optional(),client_note:z.string().max(500).optional(),location:z.string().max(120).optional(),goods:z.string().max(200).optional(),owner:z.string().max(120).optional(),promise:z.string().max(120).optional(),value:z.coerce.number().nonnegative().optional(),cost:z.coerce.number().nonnegative().optional()}).parse(req.body)
  const fields=Object.keys(x); if(!fields.length) return res.status(400).json({error:'No changes were supplied.'})
  db.prepare(`UPDATE jobs SET ${fields.map(k=>`${k}=?`).join(',')} WHERE id=?`).run(...fields.map(k=>(x as any)[k]),req.params.id)
  if(x.status) db.prepare('INSERT INTO job_events (job_id,event_type,description,client_visible,created_by) VALUES (?,?,?,1,?)').run(req.params.id,x.status,'',req.user!.id)
  audit(req.user!.id,'update','job',Number(req.params.id),x); res.json(db.prepare('SELECT * FROM jobs WHERE id=?').get(req.params.id))
}))
app.get('/api/jobs/:id/events',auth,staff,safe(async(req,res)=>res.json(db.prepare('SELECT * FROM job_events WHERE job_id=? ORDER BY id DESC').all(req.params.id))))
app.post('/api/jobs/:id/events',auth,roles('admin','operations'),safe(async(req,res)=>{const x=z.object({event_type:z.string().min(2),description:z.string().min(2).max(1000),location:z.string().max(200).optional(),client_visible:z.boolean().default(false)}).parse(req.body); const r=db.prepare('INSERT INTO job_events (job_id,event_type,description,location,client_visible,created_by) VALUES (?,?,?,?,?,?)').run(req.params.id,x.event_type,x.description,x.location||'',x.client_visible?1:0,req.user!.id); audit(req.user!.id,'create','job_event',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid)})}))

app.get('/api/jobs/:id',auth,staff,safe(async(req,res)=>{
  const job=db.prepare('SELECT * FROM jobs WHERE id=?').get(req.params.id); if(!job) return res.status(404).json({error:'This shipment does not exist.'})
  const all=(table:string)=>db.prepare(`SELECT * FROM ${table} WHERE job_id=? ORDER BY id`).all(req.params.id)
  res.json({job,events:all('job_events').reverse(),costs:all('job_costs'),decisions:all('decisions'),delivery:all('deliveries')[0]||null,documents:db.prepare("SELECT * FROM documents WHERE entity_type='job' AND entity_id=? ORDER BY id DESC").all(req.params.id)})
}))
app.post('/api/jobs/:id/costs',auth,roles('admin','operations','finance'),safe(async(req,res)=>{const x=z.object({label:z.string().min(2).max(80),quoted:z.coerce.number().nonnegative(),forecast:z.coerce.number().nonnegative(),final:z.boolean().default(false)}).parse(req.body); const r=db.prepare('INSERT INTO job_costs (job_id,label,quoted,forecast,final) VALUES (?,?,?,?,?)').run(req.params.id,x.label,x.quoted,x.forecast,x.final?1:0); audit(req.user!.id,'create','job_cost',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid)})}))
app.patch('/api/job-costs/:id',auth,roles('admin','operations','finance'),safe(async(req,res)=>{const x=z.object({forecast:z.coerce.number().nonnegative(),final:z.boolean()}).parse(req.body); db.prepare('UPDATE job_costs SET forecast=?,final=? WHERE id=?').run(x.forecast,x.final?1:0,req.params.id); audit(req.user!.id,'update','job_cost',Number(req.params.id),x); res.json({ok:true})}))
app.post('/api/jobs/:id/decisions',auth,roles('admin','operations'),safe(async(req,res)=>{const x=z.object({question:z.string().min(5).max(200),detail:z.string().max(500).default(''),amount:z.coerce.number().nonnegative().default(0)}).parse(req.body); const r=db.prepare('INSERT INTO decisions (job_id,question,detail,amount) VALUES (?,?,?,?)').run(req.params.id,x.question,x.detail,x.amount); audit(req.user!.id,'create','decision',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid)})}))
app.post('/api/jobs/:id/remind',auth,roles('admin','operations'),safe(async(req,res)=>{db.prepare('UPDATE jobs SET reminded_at=CURRENT_TIMESTAMP WHERE id=?').run(req.params.id); audit(req.user!.id,'remind','job',Number(req.params.id)); res.json({ok:true})}))
app.post('/api/jobs/:id/sign-off',auth,roles('admin','operations'),safe(async(req,res)=>{
  const x=z.object({expected:z.number().int().positive(),counted:z.number().int().nonnegative(),damage:z.string().max(500).default(''),receiver:z.string().trim().min(2).max(120),place:z.string().max(200).default(''),latitude:z.number().min(-90).max(90).nullable().default(null),longitude:z.number().min(-180).max(180).nullable().default(null),signature:z.string().max(200000).regex(/^data:image\/png;base64,[A-Za-z0-9+/=]+$/),signed_at:z.string().datetime(),photos:z.array(z.string().max(1500000).regex(/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/)).max(2).default([])}).parse(req.body)
  const job=db.prepare('SELECT * FROM jobs WHERE id=?').get(req.params.id) as any
  if(!job) return res.status(404).json({error:'This shipment does not exist.'})
  if(job.status!=='Delivered') return res.status(409).json({error:job.status==='Signed off'?'This delivery has already been signed for.':'Mark the shipment as delivered before it is signed for.'})
  const files=x.photos.map(photo=>{const name=`${crypto.randomUUID()}.jpg`; const bytes=Buffer.from(photo.split(',')[1],'base64'); fs.writeFileSync(path.join(uploadDir,name),bytes); return {name,size:bytes.length}})
  db.transaction(()=>{
    db.prepare('INSERT INTO deliveries (job_id,expected,counted,damage,receiver,place,latitude,longitude,signature,signed_at,recorded_by) VALUES (?,?,?,?,?,?,?,?,?,?,?)').run(job.id,x.expected,x.counted,x.damage,x.receiver,x.place||job.destination,x.latitude,x.longitude,x.signature,x.signed_at,req.user!.id)
    db.prepare("UPDATE jobs SET status='Signed off',waiting_for='',next_step='' WHERE id=?").run(job.id)
    db.prepare("INSERT INTO job_events (job_id,event_type,description,location,client_visible,created_by) VALUES (?,'Signed off',?,?,1,?)").run(job.id,`${x.counted} of ${x.expected} packages counted. Signed by ${x.receiver}.`,x.place||job.destination,req.user!.id)
    files.forEach((f,i)=>db.prepare("INSERT INTO documents (entity_type,entity_id,category,original_name,stored_name,mime_type,size,uploaded_by) VALUES ('job',?,'Delivery photo',?,?,'image/jpeg',?,?)").run(job.id,`Delivery photo ${i+1}.jpg`,f.name,f.size,req.user!.id))
  })()
  audit(req.user!.id,'sign_off','job',job.id,{counted:x.counted,expected:x.expected,receiver:x.receiver}); res.status(201).json({ok:true})
}))
app.get('/api/users',auth,roles('admin'),safe(async(_req,res)=>res.json(db.prepare('SELECT id,name,email,role,organisation,active FROM users ORDER BY organisation,name').all())))

const storage=multer.diskStorage({destination:uploadDir,filename:(_req,file,cb)=>cb(null,`${crypto.randomUUID()}${path.extname(file.originalname).toLowerCase()}`)})
const upload=multer({storage,limits:{fileSize:10*1024*1024},fileFilter:(_req,file,cb)=>cb(null,['application/pdf','image/png','image/jpeg','application/vnd.openxmlformats-officedocument.wordprocessingml.document'].includes(file.mimetype))})
app.get('/api/documents/file/:id',auth,safe(async(req,res)=>{
  const d=db.prepare('SELECT * FROM documents WHERE id=?').get(req.params.id) as any
  const owner=d&&d.entity_type==='job'?(db.prepare('SELECT client FROM jobs WHERE id=?').get(d.entity_id) as any)?.client:undefined
  if(!d||(req.user!.role==='customer'&&!sameClient(owner,req.user!.organisation))) return res.status(404).json({error:'This document does not exist.'})
  const file=path.join(uploadDir,path.basename(d.stored_name)); if(!fs.existsSync(file)) return res.status(404).json({error:'The file for this document is missing.'})
  res.type(d.mime_type); res.setHeader('Content-Disposition',`inline; filename*=UTF-8''${encodeURIComponent(d.original_name)}`); res.sendFile(file)
}))
app.get('/api/documents/:entityType/:entityId',auth,staff,safe(async(req,res)=>res.json(db.prepare('SELECT * FROM documents WHERE entity_type=? AND entity_id=? ORDER BY id DESC').all(req.params.entityType,req.params.entityId))))
app.post('/api/documents/:entityType/:entityId',auth,roles('admin','operations','procurement'),upload.single('file'),safe(async(req,res)=>{if(!req.file)return res.status(400).json({error:'Choose a supported document up to 10 MB.'}); const category=String(req.body.category||'General'); const r=db.prepare('INSERT INTO documents (entity_type,entity_id,category,original_name,stored_name,mime_type,size,uploaded_by) VALUES (?,?,?,?,?,?,?,?)').run(req.params.entityType,req.params.entityId,category,req.file.originalname,req.file.filename,req.file.mimetype,req.file.size,req.user!.id); audit(req.user!.id,'upload','document',r.lastInsertRowid,{category}); res.status(201).json({id:Number(r.lastInsertRowid)})}))

app.get('/api/suppliers',auth,staff,safe(async(_req,res)=>res.json(db.prepare('SELECT * FROM suppliers ORDER BY score DESC,name').all())))
app.post('/api/suppliers',auth,roles('admin','procurement'),safe(async(req,res)=>{const x=z.object({name:z.string().min(2),category:z.string().min(2),email:z.string().email().or(z.literal('')).optional(),phone:z.string().max(40).optional(),status:z.enum(['Provisional','Verified','Review due','Suspended']).default('Provisional')}).parse(req.body); const r=db.prepare('INSERT INTO suppliers (name,category,email,phone,status) VALUES (?,?,?,?,?)').run(x.name,x.category,x.email||'',x.phone||'',x.status); audit(req.user!.id,'create','supplier',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid)})}))
app.get('/api/transporters',auth,staff,safe(async(_req,res)=>res.json(db.prepare('SELECT * FROM transporters ORDER BY id DESC').all())))
app.post('/api/transporters',auth,roles('admin','operations'),safe(async(req,res)=>{const x=z.object({name:z.string().min(2),contact:z.string().max(120),vehicle_type:z.string().min(2),registration:z.string().min(2),insurance_expiry:z.string().optional()}).parse(req.body); const r=db.prepare('INSERT INTO transporters (name,contact,vehicle_type,registration,insurance_expiry) VALUES (?,?,?,?,?)').run(x.name,x.contact,x.vehicle_type,x.registration,x.insurance_expiry||null); audit(req.user!.id,'create','transporter',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid)})}))

app.get('/api/procurement',auth,staff,safe(async(_req,res)=>res.json(db.prepare('SELECT * FROM procurement_requests ORDER BY id DESC').all())))
app.post('/api/procurement',auth,roles('admin','procurement'),safe(async(req,res)=>{const x=z.object({requirement:z.string().min(2),client:z.string().min(2),amount:z.coerce.number().nonnegative(),due_date:z.string().optional()}).parse(req.body); const reference=nextReference('PR','procurement_requests'); const r=db.prepare('INSERT INTO procurement_requests (reference,requirement,client,amount,due_date,created_by) VALUES (?,?,?,?,?,?)').run(reference,x.requirement,x.client,x.amount,x.due_date||null,req.user!.id); audit(req.user!.id,'create','procurement',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid),reference})}))
app.patch('/api/procurement/:id/stage',auth,roles('admin','procurement'),safe(async(req,res)=>{const stage=z.enum(['Purchase request','RFQ issued','Bid comparison','Supplier awarded','Purchase order','Goods received','Closed']).parse(req.body.stage); db.prepare('UPDATE procurement_requests SET stage=? WHERE id=?').run(stage,req.params.id); audit(req.user!.id,'stage','procurement',Number(req.params.id),{stage}); res.json({ok:true})}))
app.get('/api/procurement/:id/bids',auth,staff,safe(async(req,res)=>res.json(db.prepare('SELECT b.*,s.name supplier FROM bids b JOIN suppliers s ON s.id=b.supplier_id WHERE procurement_id=? ORDER BY amount').all(req.params.id))))
app.post('/api/procurement/:id/bids',auth,roles('admin','procurement'),safe(async(req,res)=>{const x=z.object({supplier_id:z.coerce.number(),amount:z.coerce.number().positive(),lead_days:z.coerce.number().nonnegative(),inspection:z.enum(['Not inspected','Passed','Failed']).default('Not inspected'),notes:z.string().max(1000).optional()}).parse(req.body); const r=db.prepare('INSERT INTO bids (procurement_id,supplier_id,amount,lead_days,inspection,notes) VALUES (?,?,?,?,?,?)').run(req.params.id,x.supplier_id,x.amount,x.lead_days,x.inspection,x.notes||''); audit(req.user!.id,'create','bid',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid)})}))

app.post('/api/procurement/:id/send-offers',auth,roles('admin','procurement'),safe(async(req,res)=>{const r=db.prepare("UPDATE bids SET status='Sent to client' WHERE procurement_id=? AND inspection='Passed' AND status='Submitted'").run(req.params.id); if(!r.changes) return res.status(409).json({error:'There are no new offers that passed inspection.'}); audit(req.user!.id,'send_offers','procurement',Number(req.params.id),{offers:r.changes}); res.json({sent:r.changes})}))

app.get('/api/expenses',auth,staff,safe(async(_req,res)=>res.json(db.prepare('SELECT e.*,j.reference job_reference FROM expenses e LEFT JOIN jobs j ON j.id=e.job_id ORDER BY e.id DESC').all())))
app.post('/api/expenses',auth,roles('admin','operations','finance'),safe(async(req,res)=>{const x=z.object({job_id:z.coerce.number().optional(),category:z.string().min(2),description:z.string().min(2),amount:z.coerce.number().positive(),spent_on:z.string().min(8)}).parse(req.body); const r=db.prepare('INSERT INTO expenses (job_id,category,description,amount,spent_on,created_by) VALUES (?,?,?,?,?,?)').run(x.job_id||null,x.category,x.description,x.amount,x.spent_on,req.user!.id); if(x.job_id)db.prepare('UPDATE jobs SET cost=cost+? WHERE id=?').run(x.amount,x.job_id); audit(req.user!.id,'create','expense',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid)})}))
app.get('/api/invoices',auth,staff,safe(async(_req,res)=>res.json(db.prepare('SELECT * FROM invoices ORDER BY id DESC').all())))
app.post('/api/invoices',auth,roles('admin','finance'),safe(async(req,res)=>{const x=z.object({job_id:z.coerce.number().optional(),client:z.string().min(2),amount:z.coerce.number().positive(),due_date:z.string().optional()}).parse(req.body); const reference=nextReference('INV','invoices'); const r=db.prepare('INSERT INTO invoices (reference,job_id,client,amount,due_date) VALUES (?,?,?,?,?)').run(reference,x.job_id||null,x.client,x.amount,x.due_date||null); audit(req.user!.id,'create','invoice',r.lastInsertRowid,x); res.status(201).json({id:Number(r.lastInsertRowid),reference})}))
app.patch('/api/invoices/:id/status',auth,roles('admin','finance'),safe(async(req,res)=>{const status=z.enum(['Draft','Sent','Part paid','Paid','Overdue','Cancelled']).parse(req.body.status); db.prepare('UPDATE invoices SET status=? WHERE id=?').run(status,req.params.id); audit(req.user!.id,'status','invoice',Number(req.params.id),{status}); res.json({ok:true})}))

app.get('/api/notifications',auth,safe(async(req,res)=>res.json(db.prepare('SELECT * FROM notifications WHERE user_id IS NULL OR user_id=? ORDER BY id DESC LIMIT 50').all(req.user!.id))))
app.patch('/api/notifications/:id/read',auth,safe(async(req,res)=>{db.prepare('UPDATE notifications SET read=1 WHERE id=?').run(req.params.id); res.json({ok:true})}))
app.get('/api/audit',auth,roles('admin'),safe(async(_req,res)=>res.json(db.prepare('SELECT a.*,u.name user_name FROM audit_logs a LEFT JOIN users u ON u.id=a.user_id ORDER BY a.id DESC LIMIT 200').all())))

app.get('/api/reports/summary',auth,staff,safe(async(_req,res)=>{
  const summary=db.prepare('SELECT COUNT(*) jobs,COALESCE(SUM(value),0) revenue,COALESCE(SUM(cost),0) costs,COALESCE(SUM(value-cost),0) contribution FROM jobs').get()
  const byStatus=db.prepare('SELECT status,COUNT(*) count FROM jobs GROUP BY status').all(); const suppliers=db.prepare('SELECT name,score,status,orders FROM suppliers ORDER BY score DESC').all(); res.json({summary,byStatus,suppliers})
}))
app.get('/api/reports/operations.pdf',auth,staff,safe(async(_req,res)=>{
  res.setHeader('Content-Type','application/pdf'); res.setHeader('Content-Disposition','attachment; filename="decm-operations-report.pdf"')
  const pdf=new PDFDocument({margin:50}); pdf.pipe(res); pdf.fontSize(20).text('DECM Nexus Operations Report'); pdf.moveDown().fontSize(10).fillColor('#6c7484').text(`Generated ${new Date().toLocaleString('en-NG')}`); pdf.moveDown().fillColor('#172033')
  const rows=db.prepare('SELECT reference,client,service,origin,destination,status,promise,value,cost FROM jobs ORDER BY id DESC').all() as any[]
  rows.forEach(j=>{pdf.fontSize(12).text(`${j.reference}  ${j.client}`,{continued:false}); pdf.fontSize(9).fillColor('#6c7484').text(`${j.service} · ${j.origin} to ${j.destination} · ${j.status} · ${j.promise}`); pdf.fillColor('#172033').text(`Value: XAF ${Number(j.value).toLocaleString()}  Cost: XAF ${Number(j.cost).toLocaleString()}  Contribution: XAF ${(j.value-j.cost).toLocaleString()}`); pdf.moveDown(.6)})
  pdf.end()
}))

publicRoutes(app)
portalRoutes(app, auth)
app.use('/api',(_req,res)=>res.status(404).json({error:'Not found.'}))

const webDir = path.resolve('dist')
if (fs.existsSync(webDir)) {
  app.get('/contact',(_req,res)=>res.redirect(301,'/about#contact'))
  app.use(express.static(webDir))
  app.use((req,res,next) => {
    if (req.method === 'GET' && !req.path.startsWith('/api') && req.accepts('html')) {
      return res.sendFile(path.join(webDir,'index.html'))
    }
    next()
  })
}

app.use((err:any,_req:express.Request,res:express.Response,_next:express.NextFunction)=>{
  if(err instanceof z.ZodError)return res.status(400).json({error:'Some details are missing or not valid. Check them and try again.',issues:err.issues})
  if(err instanceof multer.MulterError)return res.status(400).json({error:err.code==='LIMIT_FILE_SIZE'?'The file is larger than 10 MB.':err.message})
  console.error(err); res.status(500).json({error:'The server could not complete this request.'})
})

if (process.env.NODE_ENV !== 'test') app.listen(port,host,()=>console.log(`DECM application ready on http://${host}:${port}`))
export default app
