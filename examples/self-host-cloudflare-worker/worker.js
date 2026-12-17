async function signHmacSha256(secret, message) {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey(
    'raw',
    enc.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  )
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function corsHeaders(env) {
  return {
    'Access-Control-Allow-Origin': env.CORS_ORIGIN || '*',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, Idempotency-Key',
    'Access-Control-Max-Age': '86400',
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url)
    const cors = corsHeaders(env)

    if (url.pathname === '/api/submit' && request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors })
    }

    if (url.pathname === '/api/submit' && request.method === 'POST') {
      if (env.API_TOKEN) {
        const auth = request.headers.get('authorization') || ''
        if (auth !== `Bearer ${env.API_TOKEN}`) {
          return new Response(JSON.stringify({ ok: false, error: 'Unauthorized' }), {
            status: 401,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
          })
        }
      }

      const rawText = await request.text()
      if (rawText.length > 256 * 1024) {
        return new Response(JSON.stringify({ ok: false, error: 'Payload too large' }), {
          status: 413,
          headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
        })
      }
      let payload
      try {
        payload = JSON.parse(rawText)
      } catch {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON' }), {
          status: 400,
          headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
        })
      }

      const submissionId = request.headers.get('idempotency-key') || payload.submissionId || `sub_${Date.now().toString(36)}`
      const timestamp = Math.floor(Date.now() / 1000)
      const forwardBody = JSON.stringify({ ...payload, submissionId, receivedAt: new Date().toISOString() })

      if (env.WEBHOOK_URL) {
        const headers = {
          'Content-Type': 'application/json; charset=utf-8',
          'Idempotency-Key': submissionId,
          'X-PrismForm-Timestamp': String(timestamp),
          'X-PrismForm-Event': 'form.submission.created',
        }
        if (env.WEBHOOK_SECRET) {
          const digest = await signHmacSha256(env.WEBHOOK_SECRET, `${timestamp}.${forwardBody}`)
          headers['X-PrismForm-Signature'] = `t=${timestamp},v1=${digest}`
        }
        const upstream = await fetch(env.WEBHOOK_URL, {
          method: 'POST',
          headers,
          body: forwardBody,
          signal: AbortSignal.timeout(10000),
        })
        if (!upstream.ok) {
          return new Response(JSON.stringify({ ok: false, upstreamStatus: upstream.status }), {
            status: 502,
            headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
          })
        }
      }

      return new Response(JSON.stringify({ ok: true, submissionId }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8', ...cors },
      })
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }
    return new Response('Mount your exported final.html into ./public/index.html', { status: 200 })
  },
}
