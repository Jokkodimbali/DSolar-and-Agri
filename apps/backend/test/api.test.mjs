// Tests d'intégration : API compilée + PostgreSQL jetable + faux ERP et faux service d'email.
// Lancement : TEST_DATABASE_URL=postgresql://…/xxx_test npm test
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { spawn, execFileSync } from 'node:child_process';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('..', import.meta.url));
const DB = process.env.TEST_DATABASE_URL;
if (!DB || !/_test(\?|$)/.test(DB)) {
  throw new Error('TEST_DATABASE_URL doit désigner une base jetable dont le nom finit par _test.');
}

const PORT = 3999;
const BASE = `http://127.0.0.1:${PORT}/api`;
const PANEL = '11111111-1111-4111-8111-111111111111';
const ERP = '22222222-2222-4222-8222-222222222222';

const emails = [];
// Faux D-Solar ERP : enregistre les commandes reçues ; son comportement se règle par test.
const erp = { received: [], refuse: null, state: {} };
let fake, prisma, serverEnv;
const apis = [];

const call = async (method, path, body, token, headers = {}, base = BASE) => {
  const res = await fetch(base + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...headers,
    },
    body: body && JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data, headers: res.headers };
};

let ip = 0;
// Chaque inscription vient d'une « adresse » différente pour ne pas toucher la limite de débit.
const nextIp = () => ({ 'X-Forwarded-For': `10.0.${Math.floor(++ip / 200)}.${ip % 200}` });
const register = (email, extra = {}) =>
  call('POST', '/auth/register', { firstName: 'Awa', lastName: 'Diop', email, password: 'motdepasse123', ...extra }, null, nextIp());
const login = (email, password = 'motdepasse123') => call('POST', '/auth/login', { email, password }, null, nextIp());

async function customer(email) {
  const res = await register(email);
  assert.equal(res.status, 201, JSON.stringify(res.data));
  return res.data;
}
async function admin(email = 'boss@example.com') {
  await register(email);
  await prisma.user.update({ where: { email }, data: { role: 'admin' } });
  return (await login(email)).data.accessToken;
}
const addProduct = (id, stock, extra = {}) =>
  prisma.product.upsert({
    where: { id },
    update: { stock, ...extra },
    create: { id, sku: `SKU-${id.slice(0, 4)}`, name: 'Panneau 300W', description: 'Panneau solaire', category: 'panel', price: 50000, wattage: 300, stock, ...extra },
  });
const orderFor = (token, productId = PANEL, quantity = 1) =>
  call('POST', '/orders', { items: [{ productId, quantity }], shippingAddress: 'Passy, face au grand marché' }, token, nextIp());
const stockOf = async (id) => (await prisma.product.findUnique({ where: { id } })).stock;

// Rejoue une migration de données sur une base qui porte déjà des valeurs.
async function applyMigration(name) {
  const sql = readFileSync(`${root}prisma/migrations/${name}/migration.sql`, 'utf8');
  for (const statement of sql.replace(/--.*$/gm, '').split(';').map((part) => part.trim()).filter(Boolean)) await prisma.$executeRawUnsafe(statement);
}

async function startApi(port, env = {}) {
  apis.push(spawn('node', [`${root}dist/main.js`], {
    cwd: tmpdir(), // aucun .env du projet n'est chargé
    env: { ...serverEnv, PORT: String(port), ...env },
    stdio: process.env.API_LOG ? 'inherit' : 'ignore',
  }));
  const base = `http://127.0.0.1:${port}/api`;
  for (let i = 0; i < 100; i++) {
    try { if ((await fetch(`${base}/health`)).ok) return base; } catch { /* pas encore prêt */ }
    await new Promise((r) => setTimeout(r, 100));
  }
  throw new Error("L'API n'a pas démarré.");
}

before(async () => {
  execFileSync('npx', ['prisma', 'migrate', 'reset', '--force', '--skip-seed', '--skip-generate'], {
    cwd: root, env: { ...process.env, DATABASE_URL: DB }, stdio: 'ignore',
  });
  const { PrismaClient } = require('@prisma/client');
  prisma = new PrismaClient({ datasources: { db: { url: DB } } });

  fake = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => (body += chunk));
    req.on('end', () => {
      res.setHeader('Content-Type', 'application/json');
      if (req.url === '/email') { emails.push(JSON.parse(body)); return res.end('{"messageId":"m1"}'); }
      if (!req.url.startsWith('/erp/') || req.headers['x-site-key'] !== 'k'.repeat(32)) { res.statusCode = 401; return res.end('{}'); }
      const [, reference, document] = req.url.replace('/erp/integrations/site/orders', '').split('/');
      if (req.method === 'POST') {
        if (erp.refuse) { res.statusCode = erp.refuse.status; return res.end(JSON.stringify({ message: erp.refuse.message })); }
        erp.received.push(JSON.parse(body));
        const ref = `ref-${erp.received.length}`;
        erp.state[ref] = { reference: ref, number: `PF-000${erp.received.length}`, status: 'pending', paymentStatus: 'pending', reserved: false, invoiceNumber: null };
        return res.end(JSON.stringify(erp.state[ref]));
      }
      if (!erp.state[reference]) { res.statusCode = 404; return res.end('{}'); }
      if (document) { res.setHeader('Content-Type', 'application/pdf'); return res.end(`%PDF ${reference}`); }
      res.end(JSON.stringify(erp.state[reference]));
    });
  });
  await new Promise((resolve) => fake.listen(0, '127.0.0.1', resolve));
  const fakeUrl = `http://127.0.0.1:${fake.address().port}`;

  serverEnv = {
    PATH: process.env.PATH, NODE_ENV: 'production', DATABASE_URL: DB,
    JWT_ACCESS_SECRET: 'test-access', JWT_REFRESH_SECRET: 'test-refresh',
    JWT_ACCESS_EXPIRES_IN: '15m', JWT_REFRESH_EXPIRES_IN: '7d',
    FRONTEND_URL: 'https://site.test', CORS_ORIGINS: 'https://site.test', TRUST_PROXY_HOPS: '1',
    ERP_API_URL: `${fakeUrl}/erp`, ERP_SITE_KEY: 'k'.repeat(32),
    CLOUDINARY_CLOUD_NAME: 'essai', CLOUDINARY_API_KEY: 'essai', CLOUDINARY_API_SECRET: 'essai',
    EMAIL_API_KEY: 'mail-test', EMAIL_API_URL: `${fakeUrl}/email`, EMAIL_FROM: 'contact@site.test',
    ADMIN_NOTIFICATION_EMAIL: 'gerant@site.test',
    TWILIO_ACCOUNT_SID: '', TWILIO_AUTH_TOKEN: '', TWILIO_FROM_PHONE: '',
  };
  await startApi(PORT);
});

after(async () => { apis.forEach((api) => api.kill()); fake?.close(); await prisma?.$disconnect(); });

test('avis et commandes ne divulguent ni empreintes ni coordonnées', async () => {
  await addProduct(PANEL, 50);
  const buyer = await customer('fuite@example.com');
  await orderFor(buyer.accessToken);
  await call('POST', `/reviews/product/${PANEL}`, { rating: 5, comment: 'Très bon produit merci' }, buyer.accessToken);
  const reviews = await call('GET', `/reviews/product/${PANEL}`);
  assert.deepEqual(Object.keys(reviews.data[0].author).sort(), ['firstName', 'id']);
  for (const res of [await orderFor(buyer.accessToken), await call('GET', '/orders/mine', null, buyer.accessToken)]) {
    assert.doesNotMatch(JSON.stringify(res.data), /passwordHash|refreshTokenHash/);
  }
});

test('la commande part dans l’ERP, qui fournit le document au seul client', async () => {
  await addProduct(PANEL, 50);
  const buyer = await customer('erp@example.com');
  const order = (await orderFor(buyer.accessToken, PANEL, 2)).data;
  const sent = erp.received.at(-1);
  assert.equal(sent.siteOrderId, order.id);
  assert.equal(sent.customer.email, 'erp@example.com');
  assert.deepEqual(sent.lines, [{ sku: 'SKU-1111', quantity: 2, unitPriceTtc: 50000 }]);
  assert.equal(order.erpNumber, `PF-000${erp.received.length}`);
  const pdf = await call('GET', `/orders/${order.id}/document`, null, buyer.accessToken);
  assert.equal(pdf.status, 200);
  assert.match(pdf.data, /^%PDF/);
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  const other = await customer('curieux@example.com');
  assert.equal((await call('GET', `/orders/${order.id}/document`, null, other.accessToken)).status, 404);
});

test('un refus de l’ERP annule la commande et rend le stock', async () => {
  await addProduct(PANEL, 5);
  const buyer = await customer('refus@example.com');
  erp.refuse = { status: 409, message: 'Stock insuffisant pour « Panneau 300W ».' };
  const refused = await orderFor(buyer.accessToken);
  assert.equal(refused.status, 409);
  assert.match(JSON.stringify(refused.data), /Stock insuffisant/, JSON.stringify(refused));
  erp.refuse = { status: 500, message: 'panne' };
  assert.equal((await orderFor(buyer.accessToken)).status, 503);
  erp.refuse = null;
  assert.equal(await stockOf(PANEL), 5);
  assert.equal((await call('GET', '/orders/mine', null, buyer.accessToken)).data.data.length, 0);
});

test('sans liaison avec l’ERP, la commande est refusée au lieu de se perdre', async () => {
  await addProduct(PANEL, 5);
  const buyer = await customer('sans-erp@example.com');
  const base = await startApi(PORT + 1, { ERP_API_URL: '', ERP_SITE_KEY: '' });
  const res = await call('POST', '/orders', { items: [{ productId: PANEL, quantity: 1 }] }, buyer.accessToken, {}, base);
  assert.equal(res.status, 503);
  assert.equal((await call('GET', '/orders/mine', null, buyer.accessToken)).data.meta.total, 0);
  assert.equal(await stockOf(PANEL), 5);
});

test('le stock ne devient jamais négatif, même en commandes simultanées', async () => {
  await addProduct(PANEL, 1);
  const buyer = await customer('stock@example.com');
  const results = await Promise.all(Array.from({ length: 8 }, () => orderFor(buyer.accessToken)));
  // Une prend la dernière unité, les autres deviennent des commandes sur devis.
  assert.deepEqual(results.map((r) => r.status), Array(8).fill(201));
  assert.equal(await stockOf(PANEL), 0);
});

test('un article épuisé se commande sur devis ; un stock partiel insuffisant reste refusé', async () => {
  await addProduct(PANEL, 0);
  const buyer = await customer('sur-commande@example.com');
  const ordered = await orderFor(buyer.accessToken, PANEL, 2);
  assert.equal(ordered.status, 201, JSON.stringify(ordered.data));
  assert.equal(erp.received.at(-1).lines[0].quantity, 2);
  assert.equal(await stockOf(PANEL), 0);

  // Refusée par l’ERP : rien n’avait été retiré du stock, rien n’est rendu.
  erp.refuse = { status: 409, message: 'Stock insuffisant pour « Panneau 300W ».' };
  assert.equal((await orderFor(buyer.accessToken, PANEL, 2)).status, 409);
  erp.refuse = null;
  assert.equal(await stockOf(PANEL), 0);

  await addProduct(PANEL, 1);
  assert.equal((await orderFor(buyer.accessToken, PANEL, 2)).status, 400);
  assert.equal(await stockOf(PANEL), 1);
});

test('le statut et la facture suivent l’ERP ; le stock publié tient compte des commandes en attente', async () => {
  const token = await admin();
  const payload = { sku: 'DS-1', name: 'Batterie 200Ah', description: '', category: 'battery', family: 'solar', price: 150000, taxRate: 0, wattage: 0, stock: 4, isApproved: true };
  const sync = () => call('PUT', `/products/integrations/erp/${ERP}`, payload, token);
  assert.equal((await sync()).status, 200);
  const buyer = await customer('suivi@example.com');
  const order = (await orderFor(buyer.accessToken, ERP)).data;
  assert.equal(order.items[0].taxRate, 0);
  await sync();
  assert.equal(await stockOf(ERP), 3, 'la commande pas encore validée reste retirée du stock publié');
  const state = Object.values(erp.state).at(-1);
  Object.assign(state, { status: 'delivered', paymentStatus: 'paid', reserved: true, invoiceNumber: 'FAC-2026-00001' });
  const mine = (await call('GET', '/orders/mine', null, buyer.accessToken)).data.data[0];
  assert.equal(mine.status, 'delivered');
  assert.equal(mine.paymentStatus, 'paid');
  assert.equal(mine.erpInvoiceNumber, 'FAC-2026-00001');
  await sync();
  assert.equal(await stockOf(ERP), 4, 'l’ERP tient désormais compte de la commande');
});

test('l’ERP peut envoyer la fiche technique d’un produit, pas un client', async () => {
  const token = await admin();
  assert.equal((await call('GET', '/products/integrations/erp/health', null, token)).data.sheets, true);
  const res = await call('GET', `/cloudinary/signature/erp-sheet/${ERP}`, null, token);
  assert.equal(res.status, 200, JSON.stringify(res.data));
  assert.equal(res.data.publicId, `erp-sheets/erp-sheet-${ERP}`);
  assert.equal(res.data.overwrite, true);
  const buyer = await customer('fiche@example.com');
  assert.equal((await call('GET', `/cloudinary/signature/erp-sheet/${ERP}`, null, buyer.accessToken)).status, 403);
});

test('la facture émise après la livraison apparaît sur le site', async () => {
  await addProduct(PANEL, 5);
  const { accessToken } = await customer('facture-tardive@example.com');
  const order = (await orderFor(accessToken)).data;
  const mine = async () => (await call('GET', '/orders/mine', null, accessToken)).data.data[0];

  erp.state[order.erpReference] = { ...erp.state[order.erpReference], status: 'delivered', reserved: true };
  assert.deepEqual([(await mine()).status, (await mine()).erpInvoiceNumber], ['delivered', null]);

  erp.state[order.erpReference].invoiceNumber = 'FAC-2026-00042';
  assert.equal((await mine()).erpInvoiceNumber, 'FAC-2026-00042');
});

test('les catégories viennent des seuls produits publiés par l’ERP', async () => {
  await prisma.productCategoryOption.create({ data: { name: 'Catégorie fantôme' } });
  await addProduct(PANEL, 1);
  await addProduct('33333333-3333-4333-8333-333333333333', 1, { category: 'retirée', isApproved: false });
  const list = (await call('GET', '/products/categories')).data;
  assert.ok(list.includes('panel'));
  assert.ok(!list.includes('Catégorie fantôme'), String(list));
  assert.ok(!list.includes('retirée'), String(list));
});

test('la notification de commande porte le numéro de devis de l’ERP', async () => {
  await addProduct(PANEL, 5);
  const buyer = await customer('numero@example.com');
  const order = (await orderFor(buyer.accessToken)).data;
  const log = await prisma.notificationLog.findFirst({ where: { orderId: order.id, type: 'order.created.customer' } });
  assert.match(log.message, new RegExp(order.erpNumber), log.message);
  assert.doesNotMatch(log.message, new RegExp(order.id), log.message);
});

test('produits, commandes, paiements, utilisateurs et mot de passe oublié ne se gèrent plus ici', async () => {
  const token = await admin();
  await addProduct(PANEL, 1);
  for (const [method, path, body] of [
    ['POST', '/products', { name: 'X' }], ['PATCH', `/products/${PANEL}`, { price: 1 }],
    ['DELETE', `/products/${PANEL}`], ['PATCH', `/products/${PANEL}/approve`],
    ['POST', '/products/categories', { name: 'x' }], ['GET', '/products/admin'],
    ['GET', '/orders'], ['GET', '/orders/summary'], ['PATCH', `/orders/${PANEL}/status`, { status: 'paid' }],
    ['GET', '/users'], ['PATCH', `/users/${PANEL}/admin`, { role: 'admin' }],
    ['GET', '/payments/providers'], ['POST', '/payments/initiate', {}], ['GET', '/payments/transactions'],
    ['POST', '/auth/forgot-password', { email: 'a@b.sn' }], ['POST', '/auth/reset-password', {}],
  ]) {
    const res = await call(method, path, body, token);
    assert.equal(res.status, 404, `${method} ${path} répond encore ${res.status}`);
  }
  assert.equal(await stockOf(PANEL), 1);
});

test('le public sait si un produit est disponible, sans voir la quantité', async () => {
  const id = '44444444-4444-4444-8444-444444444444';
  await addProduct(id, 2);
  const one = async () => (await call('GET', `/products/${id}`)).data;
  assert.equal((await one()).inStock, true);
  assert.equal('stock' in (await one()), false);
  const listed = (await call('GET', '/products?limit=100')).data.data.find((p) => p.id === id);
  assert.equal(listed.inStock, true);
  assert.equal('stock' in listed, false);
  await addProduct(id, 0);
  assert.equal((await one()).inStock, false);
  await prisma.product.delete({ where: { id } });
});

test('les paramètres publics ne donnent aucune coordonnée bancaire', async () => {
  const token = await admin('parametres@example.com');
  const { status, data } = await call('GET', '/settings/company');
  assert.equal(status, 200);
  assert.deepEqual(Object.keys(data).filter((key) => /bank|iban|bic|swift|rib|branch|account/i.test(key)), []);
  const saved = await call('PATCH', '/settings/company', { capital: 'Capital de test' }, token);
  assert.equal(saved.data.capital, 'Capital de test');
  assert.equal((await call('GET', '/settings/company')).data.capital, 'Capital de test');
});

test('limite de débit sur la connexion', async () => {
  const same = { 'X-Forwarded-For': '10.9.9.9' };
  const codes = [];
  for (let i = 0; i < 15; i++) codes.push((await call('POST', '/auth/login', { email: 'x@example.com', password: 'mauvaismdp1' }, null, same)).status);
  assert.ok(codes.includes(429), codes.join());
  const blocked = await call('POST', '/auth/login', { email: 'x@example.com', password: 'mauvaismdp1' }, null, same);
  assert.match(String(blocked.data.error.message), /Trop de tentatives/);
});

test('les notifications admin restent réservées aux admins', async () => {
  const spy = await customer('admin@d-solarandagri.local');
  await call('POST', '/contact', { name: 'Modou', email: 'modou@example.com', subject: 'Devis', message: 'Je voudrais un devis.' }, null, nextIp());
  const seen = await call('GET', '/notifications/mine', null, spy.accessToken);
  assert.equal(seen.data.length, 0, JSON.stringify(seen.data));
  assert.ok(emails.some((m) => m.to[0].email === 'gerant@site.test'));
});

test('un même email ne crée pas deux comptes', async () => {
  assert.equal((await register('Casse@example.com')).status, 201);
  assert.equal((await register('casse@example.com')).status, 409);
});

test('bornes, 404, en-têtes et origines', async () => {
  assert.equal((await call('GET', '/products?limit=1000000')).status, 400);
  assert.equal((await call('GET', '/products/inconnu')).status, 404);
  const res = await call('GET', '/health', null, null, { Origin: 'https://pirate.example' });
  assert.equal(res.headers.get('access-control-allow-origin'), null);
  assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
  assert.equal(res.headers.get('x-powered-by'), null);
});

const ENGLISH = /\b(must|should|property|unauthorized|forbidden|cannot|not found|already|too many|internal server|validation failed|expected|required|invalid|unexpected|bad request)\b/i;

test('tous les messages d’erreur sont en français', async () => {
  const token = await admin('francais@example.com');
  const client = await customer('francais-client@example.com');
  const raw = await fetch(`${BASE}/auth/login`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Forwarded-For': '10.8.0.1' }, body: '{"email":' });
  const answers = {
    'route inconnue': await call('GET', '/route-inconnue'),
    'sans connexion': await call('GET', '/orders/mine'),
    'sans les droits': await call('PATCH', '/settings/company', { capital: 'x' }, client.accessToken),
    'inscription fausse': await call('POST', '/auth/register', { firstName: 1, email: 'non', password: 'x', intrus: true }, null, nextIp()),
    'paramètres faux': await call('PATCH', '/settings/company', { legalName: 5, latitude: 'nord' }, token),
    'borne dépassée': await call('GET', '/products?limit=1000000'),
    'produit absent': await call('GET', '/products/inconnu'),
    'email déjà pris': await register('francais@example.com'),
    'corps illisible': { status: raw.status, data: await raw.json() },
  };
  const english = [];
  for (const [name, { status, data }] of Object.entries(answers)) {
    assert.ok(status >= 400, `${name} : ${status}`);
    const message = [data.error?.message].flat().join(' | ');
    if (!message || message === 'undefined' || ENGLISH.test(message)) english.push(`${name} : ${message}`);
  }
  assert.deepEqual(english, []);
});

test('l’identité publiée est celle de D-Solar ERP', async () => {
  const identity = async () => {
    const { legalName, capital, email } = (await call('GET', '/settings/company')).data;
    return { legalName, capital, email };
  };
  const expected = { legalName: 'D-Solar and Agri SUARL', capital: '1 million de FCFA', email: 'd-solarandagri@outlook.com' };
  await prisma.companySettings.deleteMany();
  assert.deepEqual(await identity(), expected);

  // La base déjà en ligne porte les anciennes valeurs : la migration les corrige.
  await prisma.companySettings.update({ where: { id: 'default' }, data: { legalName: 'D-SOLAR AND AGRI', capital: '10 millions de FCFA', email: 'ibrahima_dia@outlook.com' } });
  await applyMigration('20261230000300_company_identity_from_erp');
  assert.deepEqual(await identity(), expected);
});

test('la forme « Sarl » saisie à la main devient « SUARL »', async () => {
  // Valeurs relevées sur le site en ligne, double espace compris.
  await prisma.companySettings.update({ where: { id: 'default' }, data: { legalName: 'D-Solar and Agri  Sarl', capital: '1 millions de FCFA' } });
  await applyMigration('20261231000100_company_legal_form_suarl');
  await applyMigration('20261231000100_company_legal_form_suarl');
  const { legalName, capital } = (await call('GET', '/settings/company')).data;
  assert.deepEqual({ legalName, capital }, { legalName: 'D-Solar and Agri SUARL', capital: '1 million de FCFA' });
});

test('la commande d’initialisation crée le compte administrateur et change son mot de passe', async () => {
  const email = 'initial@example.com';
  const seed = (password) => execFileSync('npm', ['run', 'prisma:seed'], {
    cwd: root, env: { ...process.env, DATABASE_URL: DB, SUPERADMIN_EMAIL: email, SUPERADMIN_PASSWORD: password }, stdio: 'ignore',
  });
  seed('premier-mot-de-passe');
  assert.equal((await login(email, 'premier-mot-de-passe')).status, 201);
  seed('second-mot-de-passe');
  assert.equal((await login(email, 'second-mot-de-passe')).status, 201);
  assert.equal((await prisma.user.findUnique({ where: { email } })).role, 'admin');
});
