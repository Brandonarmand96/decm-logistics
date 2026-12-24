import type Database from 'better-sqlite3'
import bcrypt from 'bcryptjs'
import PDFDocument from 'pdfkit'
import fs from 'node:fs'
import path from 'node:path'

/** Demonstration records. Only used on an empty database when SEED_DEMO_DATA is not false. */
export function seedDemo(db: Database.Database, uploadDir: string) {
  const now = new Date()
  const at = (days: number, hour: number, minute = 0) => {
    const d = new Date(now)
    d.setDate(d.getDate() + days)
    d.setHours(hour, minute, 0, 0)
    return d.toISOString().slice(0, 19).replace('T', ' ')
  }
  const day = (days: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() + days)
    return new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }).format(d)
  }
  const iso = (days: number) => at(days, 12).slice(0, 10)

  db.transaction(() => {
    db.prepare('INSERT OR IGNORE INTO users (name,email,password_hash,role,organisation) VALUES (?,?,?,?,?)')
      .run('Aster Medical', 'client@aster.example', bcrypt.hashSync('ClientDemo123!', 12), 'customer', 'Aster Medical')

    const addRequest = db.prepare('INSERT INTO service_requests (reference,customer,service,origin,destination,details,status,created_by) VALUES (?,?,?,?,?,?,?,1)')
    const addJob = db.prepare(`INSERT INTO jobs (reference,request_id,client,goods,service,origin,destination,status,held,waiting_for,next_step,client_note,location,owner,promise,value,cost)
      VALUES (@reference,@request_id,@client,@goods,@service,@origin,@destination,@status,@held,@waiting_for,@next_step,@client_note,@location,@owner,@promise,@value,@cost)`)
    const jobs = [
      { reference: 'DNX-2058', client: 'BuildCore Projects', goods: 'Generators', service: 'Customs clearance', origin: 'Kribi', destination: 'Yaoundé', status: 'Customs', held: 1, waiting_for: 'Client', next_step: 'The supplier has to correct crates 3 and 4. Refile on the day the new list arrives.', client_note: 'We need a corrected packing list. Please ask your supplier to correct the weights for crates 3 and 4.', location: 'Port of Kribi', owner: 'L. Fotso', promise: 'After release', value: 1680000, cost: 1190000 },
      { reference: 'DNX-2055', client: 'Northstar Retail', goods: 'Shop shelving', service: 'Freight and transport', origin: 'Douala', destination: 'Bafoussam', status: 'Delivered', held: 0, waiting_for: 'Receiver', next_step: 'Get the store manager to count the cartons and sign.', client_note: '', location: 'Bafoussam', owner: 'P. Nkeng', promise: day(-1), value: 920000, cost: 610000 },
      { reference: 'DNX-2066', client: 'Helio Schools', goods: 'Classroom furniture', service: 'Procurement', origin: 'Supplier', destination: 'Yaoundé', status: 'Agreed', held: 0, waiting_for: 'Us', next_step: 'Offer C failed inspection. Send offers A and B.', client_note: '', location: '', owner: 'P. Nkeng', promise: day(22), value: 5300000, cost: 4610000 },
      { reference: 'DNX-2064', client: 'ReliefBridge Africa', goods: '800 hygiene kits', service: 'Humanitarian logistics', origin: 'Douala', destination: 'Bangui', status: 'Documents', held: 0, waiting_for: 'Us', next_step: 'Documents are checked. The broker needs the transit declaration draft.', client_note: '', location: 'Port of Douala', owner: 'L. Fotso', promise: day(12), value: 8640000, cost: 6900000 },
      { reference: 'DNX-2061', client: 'Aster Medical', goods: 'Cold-chain equipment', service: 'Customs clearance', origin: 'Douala', destination: 'Ngaoundéré', status: 'On the road', held: 0, waiting_for: 'Driver', next_step: 'Expected in Garoua-Boulaï this evening. Client to decide on forklift hire.', client_note: 'Next stop is Garoua-Boulaï, expected this evening.', location: 'Past Bertoua', owner: 'A. Mbarga', promise: day(2), value: 6290000, cost: 5520000 },
    ]
    const ids: Record<string, number> = {}
    jobs.forEach((job, i) => {
      const request = addRequest.run(`SR-${1040 + i}`, job.client, job.service, job.origin, job.destination, `Demonstration record: ${job.goods}`, 'Converted')
      ids[job.reference] = Number(addJob.run({ ...job, request_id: request.lastInsertRowid }).lastInsertRowid)
    })

    const event = db.prepare('INSERT INTO job_events (job_id,event_type,description,location,client_visible,created_at) VALUES (?,?,?,?,1,?)')
    const aster = ids['DNX-2061'], build = ids['DNX-2058'], north = ids['DNX-2055']
    ;([
      [aster, 'Documents checked', 'No differences found.', 'Douala', at(-6, 16, 20)],
      [aster, 'Released by customs', 'Duties paid.', 'Douala', at(-2, 10, 5)],
      [aster, 'Left the port of Douala', 'One container on one truck.', 'Douala', at(-2, 14, 30)],
      [aster, 'Arrived in Bertoua', 'Cooling units checked during the overnight stop.', 'Bertoua', at(-1, 19, 15)],
      [aster, 'Left Bertoua', 'Seal checked and photographed.', 'Bertoua', at(0, 6, 40)],
      [build, 'Unloaded at Kribi', 'Moved to the port yard.', 'Kribi', at(-3, 17, 45)],
      [build, 'Declaration filed', 'Filed by the licensed broker.', 'Kribi', at(-2, 9)],
      [build, 'Customs asked for a corrected packing list', 'Crates 3 and 4 do not match the invoice.', 'Kribi', at(-1, 11, 10)],
      [north, 'Delivered', 'Cartons unloaded at the shop. Signature still needed.', 'Bafoussam', at(-1, 11, 52)],
    ] as const).forEach((x) => event.run(...x))

    const cost = db.prepare('INSERT INTO job_costs (job_id,label,quoted,forecast,final) VALUES (?,?,?,?,?)')
    ;([
      ['Customs and duties', 3150000, 3150000, 1], ['Port handling', 620000, 560000, 1], ['Insurance', 240000, 200000, 1],
      ['Road transport', 1900000, 1900000, 0], ['Our fee', 380000, 380000, 0],
    ] as const).forEach((x) => cost.run(aster, ...x))
    db.prepare('INSERT INTO decisions (job_id,question,detail,amount) VALUES (?,?,?,?)')
      .run(aster, 'Do you want us to hire a forklift in Ngaoundéré?', 'The site has none on the delivery day.', 85000)

    const lab = addRequest.run('SR-1045', 'Aster Medical', 'Customs clearance', 'Douala', 'Yaoundé', 'Demonstration record: Lab refrigerators', 'Quoted')
    db.prepare("INSERT INTO quotations (reference,request_id,amount,currency,status,valid_until) VALUES ('QT-1001',?,4480000,'XAF','Sent',?)").run(lab.lastInsertRowid, iso(21))
    db.prepare("INSERT INTO invoices (reference,job_id,client,amount,currency,due_date,status) VALUES ('INV-1001',?,'Aster Medical',3910000,'XAF',?,'Paid')").run(aster, iso(-2))

    const supplier = db.prepare('INSERT INTO suppliers (name,category,email,score,status,orders) VALUES (?,?,?,?,?,?)')
    const supplierIds = [
      ['Atlas Industrial Supply', 'Equipment', 'orders@atlas.example', 92, 'Verified', 18],
      ['MedAxis Wholesale', 'Medical supplies', 'sales@medaxis.example', 88, 'Verified', 11],
      ['Coastal Fleet Partners', 'Transport', 'dispatch@coastal.example', 81, 'Review due', 27],
      ['Prime Office Source', 'Furniture', 'hello@prime.example', 76, 'Provisional', 8],
    ].map((x) => Number(supplier.run(...x).lastInsertRowid))
    db.prepare("INSERT INTO transporters (name,contact,vehicle_type,registration,insurance_expiry,status) VALUES ('Coastal Fleet Partners','Dispatch desk','Container truck','SAMPLE-01',?,'Verified')").run(iso(7))

    const purchase = db.prepare('INSERT INTO procurement_requests (reference,requirement,client,amount,stage,due_date,created_by) VALUES (?,?,?,?,?,?,1)')
    const furniture = purchase.run('PR-1048', 'Classroom furniture', 'Helio Schools', 5000000, 'Bid comparison', iso(22))
    purchase.run('PR-1047', '800 hygiene kits', 'ReliefBridge Africa', 8640000, 'Goods received', iso(-4))
    const bid = db.prepare('INSERT INTO bids (procurement_id,supplier_id,amount,lead_days,inspection,notes) VALUES (?,?,?,?,?,?)')
    bid.run(furniture.lastInsertRowid, supplierIds[3], 4920000, 22, 'Passed', 'Earliest delivery')
    bid.run(furniture.lastInsertRowid, supplierIds[0], 4610000, 36, 'Passed', 'Two weeks later')
    bid.run(furniture.lastInsertRowid, supplierIds[1], 4380000, 29, 'Failed', 'Weak welds on 3 chairs')

    const document = db.prepare("INSERT INTO documents (entity_type,entity_id,category,original_name,stored_name,mime_type,size,created_at) VALUES ('job',?,?,?,?,'application/pdf',?,?)")
    ;([
      ['Commercial invoice', 'Buyer: Aster Medical\n6 vaccine refrigerators, 2 cold boxes', -6],
      ['Packing list', '8 packages, 1,140 kg gross\nWeights match the commercial invoice', -6],
      ['Bill of lading', 'Port of discharge: Douala\nOne container, seal intact on arrival', -6],
      ['Customs declaration', 'Filed by the licensed broker', -3],
      ['Duty receipt', 'XAF 3,150,000 paid', -2],
    ] as const).forEach(([title, text, days], i) => {
      const stored = `demo-${i + 1}.pdf`
      const pdf = new PDFDocument({ margin: 60 })
      pdf.pipe(fs.createWriteStream(path.join(uploadDir, stored)))
      pdf.fontSize(22).text(title).moveDown().fontSize(12).text(text).moveDown(2).text('Demonstration document. Not a real record.')
      pdf.end()
      document.run(aster, title, `${title}.pdf`, stored, 1500, at(days, 16))
    })
  })()
}
