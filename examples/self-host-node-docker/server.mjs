import fs from 'node:fs'
import path from 'node:path'
import http from 'node:http'
import crypto from 'node:crypto'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PORT = Number(process.env.PORT ?? 8080)
const HOST = process.env.HOST || '0.0.0.0'
const HTML_FILE = path.resolve(process.env.HTML_FILE || path.join(__dirname, 'final.html'))
const DATA_DIR = path.resolve(process.env.DATA_DIR || path.join(__dirname, 'data'))
const WEBHOOK_URL = (process.env.WEBHOOK_URL || '').trim()
const WEBHOOK_SECRET = (process.env.WEBHOOK_SECRET || '').trim()
const CORS_ORIGIN = (process.env.CORS_ORIGIN || '*').trim()
const API_TOKEN = (process.env.API_TOKEN || '').trim()
const MAX_BODY_BYTES = 256 * 1024

fs.mkdirSync(DATA_DIR, { recursive: true })
const inboxFile = path.join(DATA_DIR, 'submissions.jsonl')

const seenIds = new Set()
if (fs.existsSync(inboxFile)) {
  for (const line of fs.readFileSync(inboxFile, 'utf8').split(/\r?\n/)) {
    if (!line.trim()) continue
    try {
      const rec = JSON.parse(line)
      if (rec && rec.submissionId) seenIds.add(String(rec.submissionId))
    } catch {
      /* ignore corrupt line */
    }
  }
}

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': CORS_ORIGIN,
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key',
  'Access-Control-Max-Age': '86400',
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []
    let total = 0
    req.on('data', (chunk) => {
      total += chunk.length
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Payload too large'), { status: 413 }))
        req.destroy()
        return
      }
      chunks.push(chunk)
    })
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'))
      } catch {
        reject(Object.assign(new Error('Invalid JSON'), { status: 400 }))
      }
    })
    req.on('error', (err) => reject(Object.assign(err, { status: 400 })))
  })
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`)

  if (url.pathname === '/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' })
    res.end(JSON.stringify({ ok: true, service: 'agentprismform-self-host', version: '2.10.0' }))
    return
  }

  if (url.pathname === '/api/submit' && req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS)
    res.end()
    return
  }

  if (url.pathname === '/api/submit' && req.method === 'POST') {
    if (API_TOKEN && req.headers.authorization !== `Bearer ${API_TOKEN}`) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS })
      res.end(JSON.stringify({ ok: false, error: 'Unauthorized' }))
      return
    }
    try {
      const payload = await readJsonBody(req)
      const submissionId = String(
        req.headers['idempotency-key'] || payload.submissionId || `sub_${Date.now().toString(36)}`,
      )
      if (seenIds.has(submissionId)) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS })
        res.end(JSON.stringify({ ok: true, status: 'duplicate', submissionId }))
        return
      }

      const record = {
        submissionId,
        receivedAt: new Date().toISOString(),
        ...payload,
      }
      seenIds.add(submissionId)
      fs.appendFileSync(inboxFile, JSON.stringify(record) + '\n', 'utf8')

      let webhookStatus = null
      if (WEBHOOK_URL && /^https?:\/\//i.test(WEBHOOK_URL)) {
        const ts = Math.floor(Date.now() / 1000)
        const body = JSON.stringify(record)
        const headers = {
          'Content-Type': 'application/json; charset=utf-8',
          'Idempotency-Key': submissionId,
          'X-PrismForm-Timestamp': String(ts),
          'X-PrismForm-Event': 'form.submission.created',
        }
        if (WEBHOOK_SECRET) {
          const digest = crypto.createHmac('sha256', WEBHOOK_SECRET).update(`${ts}.${body}`).digest('hex')
          headers['X-PrismForm-Signature'] = `t=${ts},v1=${digest}`
        }
        const upstream = await fetch(WEBHOOK_URL, {
          method: 'POST',
          headers,
          body,
          signal: AbortSignal.timeout(10000),
        })
        webhookStatus = upstream.status
      }

      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS })
      res.end(JSON.stringify({ ok: true, status: 'ingested', submissionId, webhookStatus }))
    } catch (err) {
      res.writeHead(err?.status || 500, { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS })
      res.end(JSON.stringify({ ok: false, error: err?.message || 'Internal error' }))
    }
    return
  }

  if ((url.pathname === '/' || url.pathname === '/index.html') && req.method === 'GET') {
    if (!fs.existsSync(HTML_FILE)) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
      res.end('final.html not found — copy your exported final.html here or set HTML_FILE env var')
      return
    }
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' })
    fs.createReadStream(HTML_FILE).pipe(res)
    return
  }

  res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
  res.end('Not Found')
})

server.listen(PORT, HOST, () => {
  const addr = server.address()
  process.stdout.write(JSON.stringify({ ok: true, listening: `http://${HOST}:${addr.port}`, port: addr.port }) + '\n')
})
