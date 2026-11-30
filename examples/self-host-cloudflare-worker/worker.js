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

export default {
  async fetch(request, env) {
    const url = new URL(request.url)

    if (url.pathname === '/api/submit' && request.method === 'POST') {
      const rawText = await request.text()
      if (rawText.length > 256 * 1024) {
        return new Response(JSON.stringify({ ok: false, error: 'Payload too large' }), { status: 413 })
      }
      let payload
      try {
        payload = JSON.parse(rawText)
      } catch {
        return new Response(JSON.stringify({ ok: false, error: 'Invalid JSON' }), { status: 400 })
      }

      const submissionId = payload.submissionId || `sub_${Date.now().toString(36)}`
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
        const upstream = await fetch(env.WEBHOOK_URL, { method: 'POST', headers, body: forwardBody })
        if (!upstream.ok) {
          return new Response(JSON.stringify({ ok: false, upstreamStatus: upstream.status }), { status: 502 })
        }
      }

      return new Response(JSON.stringify({ ok: true, submissionId }), {
        status: 200,
        headers: { 'Content-Type': 'application/json; charset=utf-8' },
      })
    }

    if (env.ASSETS) {
      return env.ASSETS.fetch(request)
    }
    return new Response('Mount your exported final.html into ./public/index.html', { status: 200 })
  },
}
