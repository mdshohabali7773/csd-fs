const express = require('express'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const Calc = require('./public/calc.js');
const { compute } = Calc;
const buildXlsx = require('./xlsx.js');

const DATA = path.join(__dirname, 'data'), FILE = path.join(DATA, 'db.json');
fs.mkdirSync(DATA, { recursive: true });

const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_KEY;
const SB_TABLE = 'csd_data';
const SB_ROW_ID = 1;

const supabase = (SUPABASE_URL && SUPABASE_KEY)
  ? createClient(SUPABASE_URL, SUPABASE_KEY, { auth: { persistSession: false } })
  : null;

const defaultServices = [
  { id: 'svc1', title: 'Diesel Load', titleBn: 'ডিজেল লোড', desc: 'CSD Filling Station Diesel Load Service', descBn: 'সিএসডি ফিলিং স্টেশন ডিজেল লোড সার্ভিস', image: '', icon: '⛽', active: true },
  { id: 'svc2', title: 'Octane Load', titleBn: 'অকটেন লোড', desc: 'CSD Filling Station Octane Load Service', descBn: 'সিএসডি ফিলিং স্টেশন অকটেন লোড সার্ভিস', image: '', icon: '🛢️', active: true },
  { id: 'svc3', title: 'CNG Gas Load', titleBn: 'সিএনজি গ্যাস লোড', desc: 'CSD Filling Station Gas Load Service', descBn: 'সিএসডি ফিলিং স্টেশন সিএনজি গ্যাস সার্ভিস', image: '', icon: '💨', active: true },
  { id: 'svc4', title: 'Mobil Shop', titleBn: 'মবিল শপ', desc: 'CSD Filling Station Mobil & Lubricant Shop', descBn: 'সিএসডি ফিলিং স্টেশন মবিল ও লুব্রিকেন্ট শপ', image: '', icon: '🧴', active: true },
  { id: 'svc5', title: 'Motor Parts Shop', titleBn: 'মোটর পার্টস শপ', desc: 'CSD Filling Station Genuine Motor Parts Shop', descBn: 'সিএসডি ফিলিং স্টেশন মোটর পার্টস শপ', image: '', icon: '⚙️', active: true },
  { id: 'svc6', title: 'Car Wash', titleBn: 'কার ওয়াশ', desc: 'CSD Filling Station Car Wash Service', descBn: 'সিএসডি ফিলিং স্টেশন কার ওয়াশ সার্ভিস', image: '', icon: '🚿', active: true }
];

const defaultPadProducts = [
  { id: 'pp1', name: 'Octane', category: 'Fuel', unit: 'Ltr', rate: 165 },
  { id: 'pp2', name: 'Diesel', category: 'Fuel', unit: 'Ltr', rate: 135 },
  { id: 'pp3', name: 'CNG Gas', category: 'Fuel', unit: 'm3', rate: 43 },
  { id: 'pp4', name: 'Mobil 1 (1 Ltr)', category: 'Mobil', unit: 'Pcs', rate: 1450 },
  { id: 'pp5', name: 'Mobil 1 (4 Ltr)', category: 'Mobil', unit: 'Pcs', rate: 5600 },
  { id: 'pp6', name: 'Engine Oil Filter', category: 'Motor Parts', unit: 'Pcs', rate: 650 },
  { id: 'pp7', name: 'Car Wash (Full)', category: 'Car Wash', unit: 'Service', rate: 500 }
];

const defaults = {
  users: [], docs: [], months: {}, salaries: {}, customers: [], parts: [], services: [], bookings: [], smsLog: [], smsMeta: {}, staff: [], letters: [], padTemplates: [],
  templates: [
    { id: 't1', name: 'Payment Due Reminder', text: 'প্রিয় {name}, {company}-এ আপনার {reg} গাড়ির বিল বাবদ {due} টাকা বকেয়া আছে। অনুগ্রহ করে পরিশোধ করুন।' },
    { id: 't2', name: 'Service Completed', text: 'প্রিয় {name}, আপনার {reg} গাড়ির সার্ভিস সম্পন্ন হয়েছে। গাড়ি নিয়ে যাওয়ার জন্য অনুরোধ রইল। - {company}' },
    { id: 't3', name: 'Booking Confirmation', text: 'প্রিয় {name}, {company}-এ আপনার সার্ভিস বুকিং নিশ্চিত করা হয়েছে। ধন্যবাদ।' }
  ],
  settings: {
    company: 'CSD Filling Station',
    parentOrg: 'CSD Bangladesh',
    parentSub: 'Canteen Stores Department — Under The Ministry of Defence',
    title: 'CSD Filling Station - Management & Services',
    developer: 'CSD Bangladesh IT / MHRsoft',
    domain: 'csdbangladesh.com/fillingstation',
    email: 'info@csd-fs.com',
    phone: '02-9835143, +8801769040999',
    managerPhone: '01769040949',
    address: 'CSD Filling Station, Garrison, Dhaka Cantonment, Dhaka-1206',
    headOfficeAddress: 'CSD Tower, 6th floor, Garrison Dhaka Cantonment, Dhaka-1206',
    headOfficePhone: '02-9835143, +8801769040999',
    headOfficeEmail: 'bangladeshcsd72@gmail.com',
    mapUrl: 'https://maps.google.com/?q=Dhaka+Cantonment+Dhaka+1206',
    facebookUrl: '', instagramUrl: '', linkedinUrl: '',
    heroTitle: 'CSD Filling Station',
    heroTitleBn: 'সিএসডি ফিলিং স্টেশন',
    heroSubtitle: 'A Concern of CSD Bangladesh (Canteen Stores Department, Under The Ministry of Defence)',
    heroSubtitleBn: 'সিএসডি বাংলাদেশ (ক্যান্টনমেন্ট স্টোরস ডিপার্টমেন্ট, প্রতিরক্ষা মন্ত্রণালয়ের অধীন)-এর একটি প্রতিষ্ঠান',
    aboutText: 'Providing pure Fuel (Octane, Diesel, CNG), Genuine Mobil & Lubricants, Motor Parts, and Professional Car Wash Services at Garrison, Dhaka Cantonment.',
    aboutTextBn: 'ঢাকা সেনানিবাসের গ্যারিসনে বিশুদ্ধ জ্বালানি (অকটেন, ডিজেল, সিএনজি), আসল মবিল ও লুব্রিকেন্ট, মোটর পার্টস এবং আধুনিক কার ওয়াশ সেবা প্রদান করা হয়।',
    openHours: '24/7 Fuel Service | 08:00 AM – 10:00 PM (Parts & Car Wash)',
    showRatesOnHome: true, showEmojis: true, roleMenus: {},
    padMode: false, padTopMm: 45,
    sms: { url: '', auto: false, intervalDays: 7, dueTemplate: 't1' },
    rates: { octSell: 165, dslSell: 135, octBuy: 157.125, dslBuy: 130.135 },
    lang: 'bn', theme: 'light', primary: '#0f5132', accent: '#1d4ed8', sidebar: '#0f172a',
    logo: '', parentLogo: '', favicon: '', loginBg: '', heroBg: '', padImage: '', depot: '',
    exportDefaults: { hideDepot: false, hideLorry: false },
    printPrefs: { marginTop: 5, marginRight: 5, marginBottom: 5, marginLeft: 5, size: 'A4', orientMode: 'auto', scale: 100, fontSize: 9.5, cellPadV: 2.5, cellPadH: 4, logoHeight: 40, showLogo: true, showCompany: true, showAddress: true, showTitle: true, _ts: 0 },
    staffRoles: ['Chairman CSD Bangladesh', 'Managing Director', 'Head of Filling Station, Motor Parts & Workshop', 'Manager', 'Auditor', 'Staff'],
    homeServices: defaultServices,
    padProducts: defaultPadProducts,
    customCols: [], customMenus: [], menuHidden: [],
    sheetNames: {}, sheetColNames: {}, customSheets: []
  }
};

function normalizeDb(raw) {
  const merged = { ...defaults, ...(raw || {}) };
  merged.settings = {
    ...defaults.settings,
    ...(merged.settings || {}),
    sms: { ...defaults.settings.sms, ...((merged.settings && merged.settings.sms) || {}) },
    rates: { ...defaults.settings.rates, ...((merged.settings && merged.settings.rates) || {}) },
    exportDefaults: { ...defaults.settings.exportDefaults, ...((merged.settings && merged.settings.exportDefaults) || {}) },
    printPrefs: { ...defaults.settings.printPrefs, ...((merged.settings && merged.settings.printPrefs) || {}) },
    homeServices: Array.isArray(merged.settings?.homeServices) && merged.settings.homeServices.length ? merged.settings.homeServices : defaultServices,
    padProducts: Array.isArray(merged.settings?.padProducts) && merged.settings.padProducts.length ? merged.settings.padProducts : defaultPadProducts
  };
  if (!Array.isArray(merged.padTemplates)) merged.padTemplates = [];
  if (!merged.salaries || typeof merged.salaries !== 'object') merged.salaries = {};
  if (Object.keys(merged.salaries).length === 0) {
    const seedNov = [
      { empId: '03580', name: 'SWO Md Azizul Haque (Retd)', position: 'Sr Executive', days: 30, basic: 20500, houseRent: '', mobile: 600, edn: 700, conveyance: 700, medical: 700, utility: 550, experties: 0, deduction: 0, doDays: 0, otherDoDays: 0, arear: '' },
      { empId: '03581', name: 'Sgt Md Ayub Hossain (Retd)', position: 'Executive', days: 30, basic: 18000, houseRent: '', mobile: 600, edn: 700, conveyance: 600, medical: 600, utility: 500, experties: 0, deduction: 0, doDays: 2, otherDoDays: 0, arear: '' },
      { empId: '03582', name: 'Sgt Md Shohab Ali (Retd)', position: 'Executive', days: 30, basic: 17500, houseRent: '', mobile: 500, edn: 600, conveyance: 600, medical: 600, utility: 450, experties: 0, deduction: 0, doDays: 2, otherDoDays: 0, arear: 1166.66 },
      { empId: '03583', name: 'Sgt Md Abdur Rahman (Retd)', position: 'Executive', days: 30, basic: 17500, houseRent: '', mobile: 500, edn: 600, conveyance: 600, medical: 600, utility: 450, experties: 0, deduction: 0, doDays: 7, otherDoDays: 0, arear: 4183 },
      { empId: '03584', name: 'Md Rabin Mia', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 5, otherDoDays: 0, arear: '' },
      { empId: '03585', name: 'Md Shafiqul Islam', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 1400, doDays: 6, otherDoDays: 0, arear: '' },
      { empId: '-', name: 'Md Parvez Mia', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 2, otherDoDays: 0, arear: '' },
      { empId: '03586', name: 'Ayub Ali', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 1400, doDays: 4, otherDoDays: 0, arear: '' },
      { empId: '03587', name: 'Arman Sheikh', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 5, otherDoDays: 0, arear: '' },
      { empId: '03588', name: 'Md Siddiqur Rahman', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 5, otherDoDays: 0, arear: '' },
      { empId: '03590', name: 'Md Abu Nayeem', position: 'Nozzleman', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 6, otherDoDays: 0, arear: '' },
      { empId: '03591', name: 'Md Shohagh Islam', position: 'Nozzleman', days: 30, basic: 12300, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 200, experties: 0, deduction: 0, doDays: 4, otherDoDays: 0, arear: 1680 },
      { empId: '03592', name: 'Md Samiul Islam', position: 'Nozzleman', days: 30, basic: 12300, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 200, experties: 0, deduction: 0, doDays: 4, otherDoDays: 0, arear: 1680 },
      { empId: '03605', name: 'Abdullah Afridi Junayed', position: 'Nozzleman', days: 30, basic: 12300, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 200, experties: 0, deduction: 0, doDays: 1, otherDoDays: 0, arear: '' },
      { empId: '03589', name: 'Raju Ahmed', position: 'CSA (Office Asst)', days: 30, basic: 12600, houseRent: '', mobile: 500, edn: 600, conveyance: 400, medical: 350, utility: 250, experties: 0, deduction: 0, doDays: 3, otherDoDays: 0, arear: '' },
      { empId: '-', name: 'Md Shipon', position: 'Support Staff', days: 30, basic: 10200, houseRent: '', mobile: 450, edn: 450, conveyance: 300, medical: 300, utility: 200, experties: 0, deduction: 0, doDays: 0, otherDoDays: 0, arear: '' }
    ];
    const defaultSigs = ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
    merged.salaries['2026-11'] = { title: 'Salary Sheet for Contractual Basis Manpower', note: "Note: Ser No-9 One day's Salary has been deducted due to negligence of duty.", houseRentPct: 50, rows: seedNov, signers: defaultSigs };
  }
  if (Array.isArray(merged.users)) merged.users.forEach(u => { delete u.rawPassword; });
  delete merged.secret;
  return merged;
}

let localSeed = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : defaults;
let db = normalizeDb(localSeed);

function writeLocalDb() {
  const t = FILE + '.tmp';
  fs.writeFileSync(t, JSON.stringify(db));
  fs.renameSync(t, FILE);
}

let syncTimer = null;
let savingInFlight = false;
let pendingSave = false;

async function pushToSupabase() {
  if (!supabase) return;
  if (savingInFlight) { pendingSave = true; return; }
  savingInFlight = true;
  try {
    const cleanDb = normalizeDb(db);
    delete cleanDb.secret;
    const { error } = await supabase
      .from(SB_TABLE)
      .upsert({ id: SB_ROW_ID, data: cleanDb }, { onConflict: 'id' });
    if (error) console.error('Supabase save error:', error.message);
  } catch (err) {
    console.error('Supabase unexpected save error:', err.message);
  } finally {
    savingInFlight = false;
    if (pendingSave) {
      pendingSave = false;
      pushToSupabase();
    }
  }
}

const save = () => {
  writeLocalDb();
  clearTimeout(syncTimer);
  syncTimer = setTimeout(pushToSupabase, 200);
};

async function initSupabaseSync() {
  if (!supabase) {
    console.warn('Supabase env vars missing; using local db.json only.');
    writeLocalDb();
    return;
  }
  try {
    const { data: row, error } = await supabase
      .from(SB_TABLE)
      .select('data')
      .eq('id', SB_ROW_ID)
      .maybeSingle();

    if (error) {
      console.error('Supabase load error:', error.message);
      writeLocalDb();
      return;
    }

    if (row && row.data && typeof row.data === 'object') {
      db = normalizeDb(row.data);
      writeLocalDb();
      console.log('Loaded database from Supabase csd_data');
    } else {
      db = normalizeDb(db);
      writeLocalDb();
      await pushToSupabase();
      console.log('Initialized Supabase csd_data with current db');
    }
  } catch (err) {
    console.error('Supabase init error:', err.message);
    writeLocalDb();
  }
}

const SECRET_FILE = path.join(DATA, 'secret.key');
let SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  if (fs.existsSync(SECRET_FILE)) SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim();
  else { SECRET = db.secret || crypto.randomBytes(32).toString('hex'); fs.writeFileSync(SECRET_FILE, SECRET, { mode: 0o600 }); }
}
delete db.secret;
writeLocalDb();

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor', express.static(path.join(__dirname, 'node_modules', 'html2pdf.js', 'dist')));
app.use('/vendor/jsbarcode', express.static(path.join(__dirname, 'node_modules', 'jsbarcode', 'dist')));
const UP = path.join(DATA, 'uploads'); fs.mkdirSync(UP, { recursive: true });
app.use('/uploads', express.static(UP, { setHeaders: r => r.setHeader('X-Content-Type-Options', 'nosniff') }));

const sign = u => jwt.sign({ id: u.id }, SECRET, { expiresIn: '14d' });
const pub = u => ({ customerId: u.customerId || '', id: u.id, name: u.name, username: u.username, post: u.post, rank: u.rank, email: u.email, role: u.role, approved: u.approved, staffCode: u.staffCode || '', mustChange: !!u.mustChange });

const ADMINS = ['admin'];
const WRITERS = ['admin', 'moderator', 'ithead', 'staff', 'accountant'];
const ROLES = ['admin', 'moderator', 'accountant', 'view', 'ithead', 'staff', 'management', 'customer'];

const auth = (req, res, next) => {
  let u;
  try { const { id } = jwt.verify((req.headers.authorization || '').slice(7), SECRET); u = db.users.find(x => x.id === id); if (!u || !u.approved) throw 0; }
  catch (e) { return res.status(401).json({ error: 'Login required' }); }
  if (u.role === 'customer' && !/^\/api\/(me|my|public)/.test(req.path)) return res.status(403).json({ error: 'এই অংশে প্রবেশের অনুমতি নেই' });
  if (req.method !== 'GET' && !WRITERS.includes(u.role) && !/^\/api\/(export|my)/.test(req.path)) return res.status(403).json({ error: 'আপনার শুধু দেখার অনুমতি আছে (Edit করা যাবে না)' });
  if (u.mustChange && !/^\/api\/(me|change-password)$/.test(req.path)) return res.status(403).json({ error: 'PASSWORD_CHANGE_REQUIRED', message: 'প্রথমে নতুন পাসওয়ার্ড সেট করুন' });
  if (u.role === 'accountant' && req.method !== 'GET' && /^\/api\/(staff|users|settings|admin|upload|pad-templates)/.test(req.path)) return res.status(403).json({ error: 'Accountant এই অংশে পরিবর্তন করতে পারবেন না' });
  req.user = u; next();
};
const admin = (req, res, next) => ADMINS.includes(req.user.role) ? next() : res.status(403).json({ error: 'Admin only' });
const failed = {}, WIN = 15 * 60e3;
const okYm = (req, res, next) => /^\d{4}-(0[1-9]|1[0-2])$/.test(req.params.ym) ? next() : res.status(400).json({ error: 'Bad month' });

app.post('/api/admin/verify', auth, admin, (req, res) => {
  const { password } = req.body || {};
  if (!password || !bcrypt.compareSync(String(password), req.user.hash)) {
    return res.status(400).json({ error: 'Admin password সঠিক নয়' });
  }
  res.json({ ok: true });
});

app.post('/api/admin/create-user', auth, admin, (req, res) => {
  const { name, username, email, password, role, approved, staffCode } = req.body || {};
  if (!name || !username || !email || !password) return res.status(400).json({ error: 'সব প্রয়োজনীয় ঘর পূরণ করুন' });
  const un = String(username).trim().toLowerCase();
  const em = String(email).trim().toLowerCase();
  if (db.users.some(x => x.username === un || x.email === em)) return res.status(400).json({ error: 'Username বা Email ইতিমধ্যেই নিবন্ধিত' });
  const u = {
    id: crypto.randomUUID(),
    name: String(name).trim(),
    username: un,
    email: em,
    hash: bcrypt.hashSync(String(password), 10), mustChange: true,
    role: role || 'view',
    approved: approved !== undefined ? Boolean(approved) : true,
    staffCode: staffCode ? String(staffCode).trim() : ''
  };
  db.users.push(u); save();
  res.json(pub(u));
});

app.get('/api/users', auth, admin, (q, r) => r.json(db.users.map(pub)));
app.put('/api/users/:id', auth, admin, (req, res) => {
  const u = db.users.find(x => x.id === req.params.id); if (!u) return res.status(404).json({ error: 'Not found' });
  const { name, username, email, role, approved, staffCode, customerId, password } = req.body || {};
  if (name) u.name = String(name).trim();
  if (username) {
    const un = String(username).trim().toLowerCase();
    if (un && un !== u.username && db.users.some(x => x.username === un)) return res.status(400).json({ error: 'Usernameটি ইতিমধ্যেই ব্যবহৃত' });
    u.username = un;
  }
  if (email) {
    const em = String(email).trim().toLowerCase();
    if (em && em !== u.email && db.users.some(x => x.email === em)) return res.status(400).json({ error: 'Emailটি ইতিমধ্যেই ব্যবহৃত' });
    u.email = em;
  }
  if (role) {
    if (!RO
