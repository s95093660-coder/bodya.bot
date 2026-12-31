// Подставной Google для проверок: выдаёт пропуск только по верной подписи и помнит «покупки».
import { createServer } from 'node:http';
import { createVerify, generateKeyPairSync } from 'node:crypto';

export async function fakeGoogle() {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048, publicKeyEncoding: { type: 'spki', format: 'pem' }, privateKeyEncoding: { type: 'pkcs8', format: 'pem' } });
  const G = { /** номер покупки → ответ Google */ bought: new Map(), logins: 0, asked: 0, used: [], down: false, pass: 'pass-1', port: 0, env: {}, close: () => new Promise((r) => http.close(r)) };
  const http = createServer((q, r) => {
    const send = (code, body) => { r.writeHead(code, { 'Content-Type': 'application/json' }); r.end(JSON.stringify(body)); };
    let text = ''; q.on('data', (d) => { text += d; });
    q.on('end', () => {
      if (G.down) return send(503, { error: { message: 'сбой' } });
      if (q.url === '/token') {
        G.logins++; const jwt = new URLSearchParams(text).get('assertion') ?? '', [h, p, s] = jwt.split('.'), who = JSON.parse(Buffer.from(p ?? '', 'base64url').toString() || '{}');
        const ok = createVerify('RSA-SHA256').update(`${h}.${p}`).verify(publicKey, s ?? '', 'base64url') && who.iss === 'priboy@test.iam.gserviceaccount.com' && who.scope.endsWith('/androidpublisher') && who.exp - who.iat === 3600;
        return ok ? send(200, { access_token: G.pass, expires_in: 3600 }) : send(401, { error_description: 'подпись не сошлась' });
      }
      if (q.headers.authorization !== `Bearer ${G.pass}`) return send(401, { error: { message: 'нет пропуска' } });
      const m = /^\/androidpublisher\/v3\/applications\/app\.priboysk\.game\/purchases\/products\/([^/]+)\/tokens\/([^/:]+)(:consume)?$/.exec(decodeURIComponent(q.url)), b = m && G.bought.get(m[2]);
      if (!b || b.sku !== m[1]) return send(404, { error: { message: 'нет такой покупки' } });
      if (m[3]) { G.used.push(m[2]); return send(200, {}); }
      G.asked++; setTimeout(() => send(200, { kind: 'androidpublisher#productPurchase', purchaseState: b.state ?? 0, consumptionState: 0, orderId: b.order ?? 'GPA.1111-2222-3333-44444', obfuscatedExternalAccountId: b.acct, ...(b.test ? { purchaseType: 0 } : {}) }), 20);
    });
  });
  await new Promise((r) => http.listen(0, '127.0.0.1', r)); G.port = http.address().port; const base = `http://127.0.0.1:${G.port}`;
  G.env = { GPLAY_API: base, GPLAY_KEY: JSON.stringify({ type: 'service_account', client_email: 'priboy@test.iam.gserviceaccount.com', private_key: privateKey, token_uri: `${base}/token` }) };
  return G;
}
