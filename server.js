const express = require('express'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const bcrypt = require('bcryptjs'), jwt = require('jsonwebtoken');
const { createClient } = require('@supabase/supabase-js');
const Calc = require('./public/calc.js');
const { compute } = Calc;
const buildXlsx = require('./xlsx.js');

const supabaseKey = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_KEY || process.env.SUPABASE_ANON_KEY;
const supabase = (process.env.SUPABASE_URL && supabaseKey)
  ? createClient(process.env.SUPABASE_URL, supabaseKey)
  : null;

const DB_TABLE = 'csd_data';
const DB_ROW_ID = 1;

const DATA = path.join(__dirname, 'data'), FILE = path.join(DATA, 'db.json');
fs.mkdirSync(DATA, { recursive: true });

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
  users: [], docs: [], months: {}, salaries: {}, customers: [], parts: [], services: [], bookings: [], smsLog: [], smsMeta: {}, staff: [], letters: [], padTemplates: [], cheques: [], chequeCalibration: null,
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
  const merged = (raw && typeof raw === 'object') ? { ...defaults, ...raw } : { ...defaults };
  merged.settings = {
    ...defaults.settings,
    ...(merged.settings || {}),
    sms: { ...defaults.settings.sms, ...((merged.settings && merged.settings.sms) || {}) },
    rates: { ...defaults.settings.rates, ...((merged.settings && merged.settings.rates) || {}) },
    exportDefaults: { ...defaults.settings.exportDefaults, ...((merged.settings && merged.settings.exportDefaults) || {}) },
    printPrefs: { ...defaults.settings.printPrefs, ...((merged.settings && merged.settings.printPrefs) || {}) },
    homeServices: Array.isArray(merged.settings && merged.settings.homeServices) && merged.settings.homeServices.length ? merged.settings.homeServices : defaultServices,
    padProducts: Array.isArray(merged.settings && merged.settings.padProducts) && merged.settings.padProducts.length ? merged.settings.padProducts : defaultPadProducts
  };
  if (!Array.isArray(merged.users)) merged.users = [];
  if (!Array.isArray(merged.docs)) merged.docs = [];
  if (!merged.months || typeof merged.months !== 'object') merged.months = {};
  if (!Array.isArray(merged.customers)) merged.customers = [];
  if (!Array.isArray(merged.parts)) merged.parts = [];
  if (!Array.isArray(merged.services)) merged.services = [];
  if (!Array.isArray(merged.bookings)) merged.bookings = [];
  if (!Array.isArray(merged.smsLog)) merged.smsLog = [];
  if (!merged.smsMeta || typeof merged.smsMeta !== 'object') merged.smsMeta = {};
  if (!Array.isArray(merged.staff)) merged.staff = [];
  if (!Array.isArray(merged.letters)) merged.letters = [];
  if (!Array.isArray(merged.padTemplates)) merged.padTemplates = [];
  if (!Array.isArray(merged.cheques)) merged.cheques = [];
  if (!merged.chequeCalibration || typeof merged.chequeCalibration !== 'object') merged.chequeCalibration = null;
  if (!Array.isArray(merged.templates)) merged.templates = defaults.templates;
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
  merged.users.forEach(u => { delete u.rawPassword; });
  delete merged.secret;
  return merged;
}

let db = normalizeDb(fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : defaults);

function writeLocalDb() {
  const t = FILE + '.tmp';
  fs.writeFileSync(t, JSON.stringify(db));
  fs.renameSync(t, FILE);
}

let supaQueue = Promise.resolve();
function syncDbToSupabase() {
  if (!supabase) return Promise.resolve();
  const payload = JSON.parse(JSON.stringify(db));
  supaQueue = supaQueue.then(async () => {
    try {
      const { error } = await supabase
        .from(DB_TABLE)
        .upsert({ id: DB_ROW_ID, data: payload }, { onConflict: 'id' });
      if (error) console.error('Supabase csd_data save error:', error.message);
    } catch (e) {
      console.error('Supabase csd_data save exception:', e.message || e);
    }
  });
  return supaQueue;
}

const save = () => {
  writeLocalDb();
  return syncDbToSupabase();
};

async function initDb() {
  if (!supabase) {
    writeLocalDb();
    return;
  }
  try {
    const { data, error } = await supabase
      .from(DB_TABLE)
      .select('id, data')
      .eq('id', DB_ROW_ID)
      .maybeSingle();

    if (error) {
      console.error('Supabase csd_data load error:', error.message);
      writeLocalDb();
      return;
    }

    if (data && data.data && typeof data.data === 'object' && Object.keys(data.data).length > 0) {
      db = normalizeDb(data.data);
      writeLocalDb();
      console.log(`Loaded database from Supabase ${DB_TABLE} (id=${DB_ROW_ID})`);
    } else {
      writeLocalDb();
      await syncDbToSupabase();
      console.log(`Initialized Supabase ${DB_TABLE} (id=${DB_ROW_ID})`);
    }
  } catch (e) {
    console.error('Supabase initDb exception:', e.message || e);
    writeLocalDb();
  }
}

const SECRET_FILE = path.join(DATA, 'secret.key');
let SECRET = process.env.JWT_SECRET;
if (!SECRET) {
  if (fs.existsSync(SECRET_FILE)) SECRET = fs.readFileSync(SECRET_FILE, 'utf8').trim();
  else { SECRET = crypto.randomBytes(32).toString('hex'); fs.writeFileSync(SECRET_FILE, SECRET, { mode: 0o600 }); }
}

const app = express();
app.use(express.json({ limit: '15mb' }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/vendor', express.static(path.join(__dirname, 'node_modules', 'html2pdf.js', 'dist')));
app.use('/vendor/jsbarcode', express.static(path.join(__dirname, 'node_modules', 'jsbarcode', 'dist')));
const UP = path.join(DATA, 'uploads'); fs.mkdirSync(UP, { recursive: true });
app.use('/uploads', express.static(UP, { setHeaders: r => r.setHeader('X-Content-Type-Options', 'nosniff') }));

const sign = u => jwt.sign({ id: u.id }, SECRET, { expiresIn: '14d' });
const resolveUserPhoto = u => {
  if (!u) return '';
  if (u.photo) return u.photo;
  const list = Array.isArray(db.staff) ? db.staff : [];
  const sc = String(u.staffCode || '').trim().toLowerCase();
  if (sc) {
    const byCode = list.find(s => String(s.code || '').trim().toLowerCase() === sc);
    if (byCode && byCode.photo) return byCode.photo;
  }
  const em = String(u.email || '').trim().toLowerCase();
  if (em) {
    const byEmail = list.find(s => String(s.email || '').trim().toLowerCase() === em);
    if (byEmail && byEmail.photo) return byEmail.photo;
  }
  const nm = String(u.name || '').trim().toLowerCase();
  if (nm) {
    const byName = list.find(s => String(s.name || '').trim().toLowerCase() === nm);
    if (byName && byName.photo) return byName.photo;
  }
  return '';
};
const pub = u => ({ customerId: u.customerId || '', id: u.id, name: u.name, username: u.username, post: u.post, rank: u.rank, email: u.email, role: u.role, approved: u.approved, staffCode: u.staffCode || '', photo: resolveUserPhoto(u), mustChange: !!u.mustChange });

const ADMINS = ['admin'];
const WRITERS = ['admin', 'moderator', 'ithead', 'staff', 'accountant'];
const ROLES = ['admin', 'moderator', 'accountant', 'view', 'ithead', 'staff', 'management', 'customer'];

const auth = (req, res, next) => {
  let u;
  try { const { id } = jwt.verify((req.headers.authorization || '').slice(7), SECRET); u = db.users.find(x => x.id === id); if (!u || !u.approved) throw 0; }
  catch (e) { return res.status(401).json({ error: 'Login required' }); }
  if (u.role === 'customer' && !/^\/api\/(me|my|public|profile)/.test(req.path)) return res.status(403).json({ error: 'এই অংশে প্রবেশের অনুমতি নেই' });
  if (req.method !== 'GET' && !WRITERS.includes(u.role) && !/^\/api\/(export|my|profile|upload)/.test(req.path)) return res.status(403).json({ error: 'আপনার শুধু দেখার অনুমতি আছে (Edit করা যাবে না)' });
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

app.post('/api/admin/create-user', auth, admin, async (req, res) => {
  const { name, username, email, password, role, approved, staffCode } = req.body || {};
  if (!name || !username || !email || !password) return res.status(400).json({ error: 'সব প্রয়োজনীয় ঘর পূরণ করুন' });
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
  db.users.push(u); await save();
  res.json(pub(u));
});

app.get('/api/users', auth, admin, (q, r) => r.json(db.users.map(pub)));
app.put('/api/users/:id', auth, admin, async (req, res) => {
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
    if (!ROLES.includes(role)) return res.status(400).json({ error: 'Bad role' });
    if (u.id === req.user.id && !ADMINS.includes(role)) return res.status(400).json({ error: 'নিজের Admin অধিকার সরানো যাবে না' });
    u.role = role;
  }
  if (approved !== undefined) u.approved = Boolean(approved);
  if (staffCode !== undefined) u.staffCode = String(staffCode).trim();
  if (customerId !== undefined) u.customerId = customerId;
  if (password !== undefined && password !== '') {
    if (String(password).length < 6) return res.status(400).json({ error: 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
    u.hash = bcrypt.hashSync(String(password), 10); u.mustChange = true;
  }
  await save(); res.json(pub(u));
});
app.post('/api/users/:id/approve', auth, admin, async (req, res) => { const u = db.users.find(x => x.id === req.params.id); if (u) { u.approved = true; await save(); } res.json({ ok: true }); });
app.delete('/api/users/:id', auth, admin, async (req, res) => { if (req.params.id !== req.user.id) { db.users = db.users.filter(x => x.id !== req.params.id); await save(); } res.json({ ok: true }); });

const prevYm = ym => { const [y, m] = ym.split('-').map(Number); const d = new Date(y, m - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
function prevMpClosingFor(ym) {
  const py = prevYm(ym), pm = db.months[py];
  if (!pm) return 0;
  const c = compute(pm, py);
  const hasStockFields = pm.mpStock && Object.values(pm.mpStock).some(v => v !== undefined && v !== null && v !== '');
  if (hasStockFields) return Calc.motorStockSummary(pm, c.t.parts).closing;
  if (pm.motorClosing !== undefined && pm.motorClosing !== null && pm.motorClosing !== '') return num(pm.motorClosing);
  return 0;
}
function blankMonth(ym) {
  const R = db.settings.rates, pm = db.months[prevYm(ym)];
  let opening = { octane: { ltr: 0, rate: R.octBuy }, diesel: { ltr: 0, rate: R.dslBuy } };
  if (pm) { const c = compute(pm, prevYm(ym)).stock; opening = { octane: { ltr: c.oct.closing, rate: pm.rates.octBuy }, diesel: { ltr: c.dsl.closing, rate: pm.rates.dslBuy } }; }
  const prevMpCl = prevMpClosingFor(ym);
  return {
    rates: { ...R }, opening, poCharge: 0, motorCogs: 0, motorExp: 0,
    motorClosing: prevMpCl || 0,
    mpStock: { opening: prevMpCl ? prevMpCl : '', purchases: '', totalStock: '', totalSale: '', closing: '' },
    onGround: { octane: 0, diesel: 0 }, prevAdj: { octane: 0, diesel: 0 }, purchases: [], sales: {}
  };
}
app.get('/api/month/:ym', auth, okYm, (req, res) => {
  const ym = req.params.ym;
  const m = db.months[ym];
  if (!m) return res.json(blankMonth(ym));
  const out = { ...m, _prevMpClosing: prevMpClosingFor(ym) };
  res.json(out);
});
app.put('/api/month/:ym', auth, okYm, async (req, res) => {
  const b = req.body || {};
  if (!b.rates || !b.opening || !Array.isArray(b.purchases) || typeof b.sales !== 'object') return res.status(400).json({ error: 'Bad data' });
  delete b._prevMpClosing;
  db.months[req.params.ym] = b; await save(); res.json({ ok: true });
});

app.get('/api/docs', auth, (q, r) => r.json(db.docs));
app.post('/api/docs', auth, async (req, res) => {
  const d = req.body || {};
  if (d.id) { const i = db.docs.findIndex(x => x.id === d.id); if (i >= 0) db.docs[i] = { ...db.docs[i], ...d }; }
  else {
    const prefix = d.type === 'invoice' ? 'INV' : 'JC', c = db.docs.filter(x => x.type === d.type).length + 1;
    if (d.type === 'invoice') (d.items || []).forEach(it => { const p = db.parts.find(x => x.id === it.partId); if (p) p.qty = Math.max(0, num(p.qty) - num(it.qty)); });
    db.docs.unshift({ ...d, id: crypto.randomUUID(), no: `${prefix}-${String(c).padStart(5, '0')}`, by: req.user.name });
  }
  await save(); res.json({ ok: true });
});
app.delete('/api/docs/:id', auth, async (req, res) => { db.docs = db.docs.filter(x => x.id !== req.params.id); await save(); res.json({ ok: true }); });

app.get('/api/staff', auth, (req, res) => {
  db.staff.forEach((s, idx) => {
    if (!s.code) s.code = `CSD-FS-A${idx + 1}`;
  });
  const sorted = [...db.staff].sort((a, b) => (Number(a.order) || 9999) - (Number(b.order) || 9999));
  res.json(sorted);
});
app.post('/api/staff', auth, admin, async (req, res) => {
  const d = req.body || {};
  if (d.id) {
    const i = db.staff.findIndex(x => x.id === d.id);
    if (i < 0) return res.status(404).json({ error: 'Not found' });
    db.staff[i] = { ...db.staff[i], ...d, order: d.order !== undefined ? Number(d.order) : (db.staff[i].order ?? i + 1) };
  } else {
    d.id = crypto.randomUUID();
    d.order = d.order !== undefined ? Number(d.order) : (db.staff.length + 1);
    if (!d.code) {
      let maxNum = 0;
      db.staff.forEach(s => {
        const m = (s.code || '').match(/CSD-FS-A(\d+)/i);
        if (m) { const num = parseInt(m[1], 10); if (num > maxNum) maxNum = num; }
      });
      d.code = `CSD-FS-A${maxNum + 1}`;
    }
    db.staff.push(d);
  }
  db.staff.sort((a, b) => (Number(a.order) || 9999) - (Number(b.order) || 9999));
  db.staff.forEach((s, idx) => s.order = idx + 1);
  await save(); res.json(d);
});
app.post('/api/staff/reorder', auth, admin, async (req, res) => {
  const ids = (req.body || {}).ids;
  if (!Array.isArray(ids)) return res.status(400).json({ error: 'Bad order list' });
  const map = new Map(db.staff.map(s => [s.id, s]));
  const next = [];
  ids.forEach(id => { if (map.has(id)) { next.push(map.get(id)); map.delete(id); } });
  map.forEach(s => next.push(s));
  next.forEach((s, idx) => s.order = idx + 1);
  db.staff = next;
  await save(); res.json(db.staff);
});
app.delete('/api/staff/:id', auth, admin, async (req, res) => {
  db.staff = db.staff.filter(x => x.id !== req.params.id);
  db.staff.forEach((s, idx) => s.order = idx + 1);
  await save(); res.json({ ok: true });
});

const MIME = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/gif': 'gif', 'image/svg+xml': 'svg', 'image/x-icon': 'ico', 'application/pdf': 'pdf', 'application/msword': 'doc', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'docx' };
app.post('/api/upload', auth, async (req, res) => {
  try {
    const m = /^data:([\w\/+.-]+);base64,([A-Za-z0-9+\/=\s]+)$/.exec((req.body || {}).data || '');
    if (!m || !MIME[m[1]]) return res.status(400).json({ error: 'Unsupported file type' });
    const buf = Buffer.from(m[2], 'base64');
    if (buf.length > 10 * 1024 * 1024) return res.status(400).json({ error: 'File too large (max 10MB)' });

    const ext = MIME[m[1]];
    const name = crypto.randomUUID() + '.' + ext;

    if (supabase) {
      const filePath = `uploads/${name}`;
      const { error } = await supabase.storage
        .from('images')
        .upload(filePath, buf, { contentType: m[1], upsert: false });

      if (error) {
        console.error('Supabase upload error:', error);
        return res.status(500).json({ error: 'Supabase upload failed: ' + error.message });
      }

      const { data: pubData } = supabase.storage.from('images').getPublicUrl(filePath);
      return res.json({ url: pubData.publicUrl });
    }

    fs.writeFileSync(path.join(UP, name), buf);
    res.json({ url: '/uploads/' + name });
  } catch (e) {
    console.error('Upload error:', e);
    res.status(500).json({ error: 'Upload failed' });
  }
});

function xlColLetterTo1Based(l) {
  let idx = 0;
  const s = String(l || '').toUpperCase();
  for (let i = 0; i < s.length; i++) idx = idx * 26 + (s.charCodeAt(i) - 64);
  return idx;
}
function xlParseCsv(text) {
  const rows = [];
  let row = [], cur = '', inQ = false;
  const clean = String(text || '').replace(/^\uFEFF/, '');
  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    if (inQ) {
      if (ch === '"' && clean[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') inQ = false;
      else cur += ch;
    } else if (ch === '"') inQ = true;
    else if (ch === ',') { row.push(cur); cur = ''; }
    else if (ch === '\r') { if (clean[i + 1] === '\n') i++; row.push(cur); rows.push(row); row = []; cur = ''; }
    else if (ch === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if (cur.length || row.length) { row.push(cur); rows.push(row); }
  return rows.slice(0, 1050).map(r => r.slice(0, 50).map(v => {
    const s = String(v ?? '').trim();
    if (!s) return { val: '', formula: '', isDate: false };
    if (s.startsWith('=')) return { val: '', formula: s.slice(1), isDate: false };
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { val: s, formula: '', isDate: true };
    const noComma = s.replace(/,/g, '');
    if (/^-?\d+(\.\d+)?$/.test(noComma)) return { val: Number(noComma), formula: '', isDate: false };
    return { val: s, formula: '', isDate: false };
  }));
}
function xlReadCell(cell) {
  if (!cell) return { val: '', formula: '', isDate: false };
  const raw = cell.value;
  let formula = '';
  try { if (cell.formula) formula = String(cell.formula); } catch { }
  let v = raw;
  if (raw && typeof raw === 'object' && !(raw instanceof Date)) {
    if (raw.formula) formula = formula || String(raw.formula);
    if (Array.isArray(raw.richText)) v = raw.richText.map(p => p.text || '').join('');
    else if (raw.result !== undefined) v = raw.result;
    else if (raw.text !== undefined) v = raw.text;
    else if (raw.error) v = '';
  }
  if (v && typeof v === 'object' && v.error) v = '';
  if (v instanceof Date) {
    const iso = `${v.getUTCFullYear()}-${String(v.getUTCMonth() + 1).padStart(2, '0')}-${String(v.getUTCDate()).padStart(2, '0')}`;
    return { val: iso, formula, isDate: true };
  }
  if (typeof v === 'number') return { val: Number.isFinite(v) ? v : 0, formula, isDate: false };
  if (typeof v === 'boolean') return { val: v ? 'Yes' : 'No', formula, isDate: false };
  const str = String(v ?? '').trim();
  const fmtStr = String(cell.numFmt || '');
  const looksDateStr = /^\d{4}-\d{2}-\d{2}$/.test(str);
  return { val: str, formula, isDate: looksDateStr || (/[dy].*[my]/i.test(fmtStr) && !!str) };
}
function xlAnalyzeGrid(sheetName, grid, fallbackTitle, headerRowOverride) {
  const maxR = Math.min(grid.length, 1050);
  const maxC = grid.reduce((m, r) => Math.max(m, r.length), 0);
  const get = (r, c) => (grid[r - 1] && grid[r - 1][c - 1]) ? grid[r - 1][c - 1] : { val: '', formula: '', isDate: false };
  const nonEmptyCount = r => {
    let cnt = 0;
    for (let c = 1; c <= maxC; c++) if (get(r, c).val !== '' || get(r, c).formula) cnt++;
    return cnt;
  };

  let headerRow = Number(headerRowOverride);
  if (!Number.isInteger(headerRow) || headerRow < 1 || headerRow > maxR) {
    let bestRow = 1, bestScore = -1;
    const scanMax = Math.min(15, maxR);
    for (let r = 1; r <= scanMax; r++) {
      let txtCnt = 0, numCnt = 0, nonEmp = 0;
      for (let c = 1; c <= maxC; c++) {
        const cell = get(r, c);
        if (cell.val === '' && !cell.formula) continue;
        nonEmp++;
        if (typeof cell.val === 'number') numCnt++;
        else if (!cell.isDate) txtCnt++;
      }
      if (nonEmp < 2) continue;
      const belowNonEmp = r < maxR ? nonEmptyCount(r + 1) : 0;
      const score = txtCnt * 4 + nonEmp + (belowNonEmp >= 2 ? 3 : 0) - numCnt * 2;
      if (score > bestScore) { bestScore = score; bestRow = r; }
    }
    headerRow = bestRow;
  }

  let suggestedTitle = String(sheetName || '').trim();
  if (!suggestedTitle || /^sheet\d+$/i.test(suggestedTitle)) {
    suggestedTitle = fallbackTitle || suggestedTitle || 'Custom Excel Sheet';
    for (let r = 1; r < headerRow; r++) {
      const texts = [];
      for (let c = 1; c <= maxC; c++) { const v = String(get(r, c).val || '').trim(); if (v && !texts.includes(v)) texts.push(v); }
      if (texts.length === 1 && texts[0].length >= 3 && texts[0].length <= 80 && !/company|csd/i.test(texts[0])) {
        suggestedTitle = texts[0];
        break;
      }
    }
  }

  const colIdxs = [];
  for (let c = 1; c <= maxC; c++) {
    const h = get(headerRow, c);
    let hasData = h.val !== '' || !!h.formula;
    if (!hasData) {
      for (let r = headerRow + 1; r <= Math.min(maxR, headerRow + 30); r++) {
        const d = get(r, c);
        if (d.val !== '' || d.formula) { hasData = true; break; }
      }
    }
    if (hasData) colIdxs.push(c);
  }

  const excelColToOutCol = new Map();
  colIdxs.forEach((excC, idx) => excelColToOutCol.set(excC, idx));

  const mapFormula = (rawF, srcRowNum) => {
    let expr = String(rawF || '').replace(/^\s*=/, '').replace(/\$/g, '').trim();
    if (!expr) return '';
    expr = expr.replace(/\b([A-Z]{1,2})(\d+)\b/gi, (m, colL) => {
      const up = colL.toUpperCase();
      if (['SUM', 'AVERAGE', 'ABS', 'ROUND', 'MAX', 'MIN', 'IF', 'AND', 'OR'].includes(up)) return m;
      const outIdx = excelColToOutCol.get(xlColLetterTo1Based(up));
      return outIdx !== undefined ? Calc.colIndexToLetter(outIdx + 1) : up;
    });
    return expr;
  };

  const dataRawRows = [];
  const totalSummaryCols = new Set();
  let ignoredSummaryRows = 0;
  for (let r = headerRow + 1; r <= maxR && dataRawRows.length < 1000; r++) {
    const cells = colIdxs.map(c => get(r, c));
    if (cells.every(x => x.val === '' && !x.formula)) continue;
    const firstTexts = cells.slice(0, 2).map(x => String(x.val || '').trim());
    const hasTotalLabel = firstTexts.some(t => /^(total|grand\s*total|sub[\s-]*total|net\s*total|avg|average|মোট|সর্বমোট)\b/i.test(t));
    const hasVerticalSum = cells.some(x => {
      const m = /\b(SUM|AVERAGE)\s*\(\s*[A-Z]{1,2}(\d+)\s*:\s*[A-Z]{1,2}(\d+)\s*\)/i.exec(x.formula);
      return m && m[2] !== m[3];
    });
    if (hasTotalLabel || hasVerticalSum) {
      ignoredSummaryRows++;
      cells.forEach((x, idx) => {
        if (x.formula && /\b(SUM|AVERAGE)\b/i.test(x.formula)) totalSummaryCols.add(idx);
      });
      continue;
    }
    dataRawRows.push({ r, cells });
  }

  const usedKeys = new Set();
  const columns = colIdxs.map((excC, idx) => {
    let rawTitle = String(get(headerRow, excC).val || '').trim();
    if (!rawTitle && headerRow > 1) rawTitle = String(get(headerRow - 1, excC).val || '').trim();
    const title = rawTitle || `Column ${Calc.colIndexToLetter(idx + 1)}`;
    let baseKey = 'c' + idx + '_' + title.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 12);
    if (!baseKey || usedKeys.has(baseKey)) baseKey = `col_${idx}_${Calc.colIndexToLetter(idx + 1).toLowerCase()}`;
    usedKeys.add(baseKey);

    let formulaCnt = 0, dateCnt = 0, numCnt = 0, txtCnt = 0, sampleFormula = '';
    dataRawRows.forEach(rw => {
      const cell = rw.cells[idx];
      if (cell.formula) { formulaCnt++; if (!sampleFormula) sampleFormula = mapFormula(cell.formula, rw.r); }
      else if (cell.val !== '') {
        if (cell.isDate) dateCnt++;
        else if (typeof cell.val === 'number') numCnt++;
        else txtCnt++;
      }
    });

    let type = 'text';
    if (formulaCnt > 0 && sampleFormula) type = 'formula';
    else if (dateCnt > 0 && txtCnt === 0 && numCnt === 0) type = 'date';
    else if (numCnt > 0 && txtCnt === 0) type = 'number';
    else if (/date|তারিখ/i.test(title) && numCnt === 0 && txtCnt === 0) type = 'date';
    else if (/(qty|ltr|rate|price|amount|total|charge|cost|profit|tk|bill|salary|basic|number|count|পরিমাণ|দর|মোট|টাকা)/i.test(title) && txtCnt === 0) type = 'number';

    const shouldTotal = totalSummaryCols.has(idx) || ((type === 'number' || type === 'formula') && !/^(sl|s\/?n|no|id|rate|price|দর|#)$/i.test(title));
    return { key: baseKey, title, type, formula: type === 'formula' ? sampleFormula : '', total: shouldTotal };
  });

  const rows = dataRawRows.map(rw => {
    const obj = {};
    columns.forEach((col, idx) => {
      if (col.type === 'formula') return;
      const cell = rw.cells[idx];
      if (col.type === 'number') {
        if (cell.val === '') obj[col.key] = '';
        else obj[col.key] = typeof cell.val === 'number' ? cell.val : (Number(String(cell.val).replace(/,/g, '')) || 0);
      } else {
        obj[col.key] = cell.val ?? '';
      }
    });
    return obj;
  });

  const rawPreview = [];
  for (let r = 1; r <= Math.min(12, maxR); r++) {
    rawPreview.push({
      rowNum: r,
      cells: Array.from({ length: Math.min(maxC, 12) }, (_, ci) => {
        const cell = get(r, ci + 1);
        return String(cell.formula ? `=${cell.formula}` : (cell.val ?? '')).slice(0, 40);
      })
    });
  }

  return { sheetName, suggestedTitle, headerRow, maxRows: maxR, colCount: columns.length, columns, rows, ignoredSummaryRows, rawPreview };
}

app.post('/api/parse-excel-template', auth, async (req, res) => {
  try {
    const { filename, base64, headerRowMap } = req.body || {};
    const safeName = String(filename || 'upload.xlsx');
    const ext = safeName.split('.').pop().toLowerCase();
    if (ext === 'xls') return res.status(400).json({ error: 'Legacy .xls format is not supported. Please save the file as .xlsx or .csv in Excel and upload again.' });
    if (!['xlsx', 'xlsm', 'csv'].includes(ext)) return res.status(400).json({ error: 'Unsupported file type. Please upload an .xlsx, .xlsm, or .csv file.' });

    const b64 = String(base64 || '').replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
    if (!b64) return res.status(400).json({ error: 'Empty Excel file payload' });
    const buf = Buffer.from(b64, 'base64');
    if (!buf.length || buf.length > 10 * 1024 * 1024) return res.status(400).json({ error: 'File must be under 10 MB' });

    const fallbackTitle = safeName.replace(/\.(xlsx|xlsm|csv)$/i, '').replace(/[_-]+/g, ' ').trim() || 'Custom Sheet';
    const sheets = [];

    if (ext === 'csv') {
      const grid = xlParseCsv(buf.toString('utf8'));
      const analyzed = xlAnalyzeGrid(fallbackTitle, grid, fallbackTitle, (headerRowMap || {})[fallbackTitle]);
      if (analyzed.columns.length) sheets.push(analyzed);
    } else {
      const ExcelJS = require('exceljs');
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(buf);
      for (const ws of wb.worksheets) {
        const rCnt = Math.min(ws.rowCount || 0, 1050);
        const cCnt = Math.min(ws.columnCount || ws.actualColumnCount || 0, 50);
        if (!rCnt || !cCnt) continue;
        const grid = [];
        for (let r = 1; r <= rCnt; r++) {
          const xlRow = ws.getRow(r);
          const arr = [];
          for (let c = 1; c <= cCnt; c++) arr.push(xlReadCell(xlRow.getCell(c)));
          grid.push(arr);
        }
        const analyzed = xlAnalyzeGrid(ws.name, grid, fallbackTitle, (headerRowMap || {})[ws.name]);
        if (analyzed.columns.length) sheets.push(analyzed);
      }
    }

    if (!sheets.length) return res.status(400).json({ error: 'No table columns or data found in this Excel file.' });
    res.json({ filename: safeName, sheets });
  } catch (e) {
    console.error('parse-excel-template error:', e);
    res.status(400).json({ error: 'Failed to read Excel file. Make sure it is a valid .xlsx or .csv file.' });
  }
});

app.get('/api/public', (q, r) => {
  const s = db.settings;
  const publicStaff = [...(db.staff || [])]
    .sort((a, b) => (Number(a.order) || 9999) - (Number(b.order) || 9999))
    .map(x => ({
      id: x.id,
      name: x.name || '',
      nameBn: x.nameBn || '',
      designation: x.designation || '',
      designationBn: x.designationBn || '',
      phone: x.phone || '',
      email: x.email || '',
      address: x.address || '',
      photo: x.photo || '',
      order: x.order || 0,
      extra: Array.isArray(x.extra) ? x.extra : []
    }));
  r.json({
    company: s.company, parentOrg: s.parentOrg, parentSub: s.parentSub, title: s.title, developer: s.developer, domain: s.domain,
    email: s.email, phone: s.phone, managerPhone: s.managerPhone, address: s.address,
    headOfficeAddress: s.headOfficeAddress, headOfficePhone: s.headOfficePhone, headOfficeEmail: s.headOfficeEmail,
    mapUrl: s.mapUrl, facebookUrl: s.facebookUrl, instagramUrl: s.instagramUrl, linkedinUrl: s.linkedinUrl,
    heroTitle: s.heroTitle, heroTitleBn: s.heroTitleBn, heroSubtitle: s.heroSubtitle, heroSubtitleBn: s.heroSubtitleBn,
    aboutText: s.aboutText, aboutTextBn: s.aboutTextBn, openHours: s.openHours, showRatesOnHome: s.showRatesOnHome,
    showStaffOnHome: s.showStaffOnHome !== false, homeStaffTitle: s.homeStaffTitle || '', homeStaffTitleBn: s.homeStaffTitleBn || '',
    staff: publicStaff,
    rates: s.showRatesOnHome ? { octSell: s.rates?.octSell, dslSell: s.rates?.dslSell } : null,
    logo: s.logo, parentLogo: s.parentLogo, favicon: s.favicon, loginBg: s.loginBg, heroBg: s.heroBg,
    homeServices: (s.homeServices || []).filter(x => x.active !== false),
    hasUsers: db.users.length > 0,
    lang: s.lang, theme: s.theme, primary: s.primary, accent: s.accent, sidebar: s.sidebar, showEmojis: s.showEmojis !== false
  });
});

app.post('/api/signup', async (req, res) => {
  const { name, username, post, rank, email, password } = req.body || {};
  if (!name || !username || !email || !password || password.length < 6) return res.status(400).json({ error: 'সব ঘর পূরণ করুন (পাসওয়ার্ড কমপক্ষে ৬ অক্ষর)' });
  const un = String(username).trim().toLowerCase(), em = String(email).trim().toLowerCase();
  if (db.users.some(u => u.username === un || u.email === em)) return res.status(400).json({ error: 'Username বা Email আগে থেকেই আছে' });
  const first = db.users.length === 0;
  const u = { id: crypto.randomUUID(), name, username: un, post: post || '', rank: rank || '', email: em, hash: bcrypt.hashSync(password, 10), role: first ? 'admin' : 'view', approved: first };
  db.users.push(u); await save();
  res.json(first ? { token: sign(u), user: pub(u) } : { pending: true });
});
app.post('/api/login', (req, res) => {
  const { login, password } = req.body || {};
  const k = String(login || '').trim().toLowerCase(), fk = (req.ip || '') + '|' + k, f = failed[fk];
  if (f && f.n >= 10 && Date.now() - f.t < WIN) return res.status(429).json({ error: 'অনেকবার ভুল হয়েছে। ১৫ মিনিট পরে আবার চেষ্টা করুন।' });
  const u = db.users.find(x => x.username === k || x.email === k);
  if (!u || !bcrypt.compareSync(String(password || ''), u.hash)) { failed[fk] = { n: (f && Date.now() - f.t < WIN ? f.n : 0) + 1, t: Date.now() }; return res.status(400).json({ error: 'Username/Email বা Password ভুল' }); }
  delete failed[fk];
  if (!u.approved) return res.status(403).json({ error: 'আপনার অ্যাকাউন্ট এখনো Admin অনুমোদন করেননি' });
  res.json({ token: sign(u), user: pub(u) });
});
app.get('/api/me', auth, (req, res) => res.json(pub(req.user)));
app.post('/api/profile/photo', auth, async (req, res) => {
  const photo = String((req.body || {}).photo || '').trim();
  if (photo && !photo.startsWith('/uploads/') && !/^https?:\/\//i.test(photo) && !/^data:image\//.test(photo)) return res.status(400).json({ error: 'Invalid photo format' });
  req.user.photo = photo;
  await save();
  res.json(pub(req.user));
});
app.post('/api/change-password', auth, async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!oldPassword || !newPassword || String(newPassword).length < 6) return res.status(400).json({ error: 'নতুন পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে' });
  if (!bcrypt.compareSync(String(oldPassword), req.user.hash)) return res.status(400).json({ error: 'বর্তমান পাসওয়ার্ড সঠিক নয়' });
  req.user.hash = bcrypt.hashSync(String(newPassword), 10); req.user.mustChange = false;
  await save(); res.json({ ok: true });
});

app.get('/api/settings', auth, (q, r) => { const s = JSON.parse(JSON.stringify(db.settings)); if (!ADMINS.includes(q.user.role)) s.sms.url = s.sms.url ? '(hidden)' : ''; r.json(s); });
app.put('/api/settings', auth, admin, async (req, res) => {
  db.settings = {
    ...db.settings, ...req.body,
    rates: { ...db.settings.rates, ...(req.body.rates || {}) },
    sms: { ...db.settings.sms, ...(req.body.sms || {}) },
    exportDefaults: { ...db.settings.exportDefaults, ...(req.body.exportDefaults || {}) },
    printPrefs: { ...(db.settings.printPrefs || {}), ...((req.body && req.body.printPrefs) || {}) }
  };
  await save(); res.json(db.settings);
});
app.post('/api/print-prefs', async (req, res) => {
  try {
    const hdr = req.headers.authorization || '';
    const tk = hdr.startsWith('Bearer ') ? hdr.slice(7) : String((req.body && req.body.token) || '');
    const { id } = jwt.verify(tk, SECRET);
    const u = db.users.find(x => x.id === id);
    if (!u || !u.approved) return res.status(401).json({ error: 'Unauthorized' });
    const p = (req.body && req.body.prefs) || {};
    const clamp = (v, min, max, fb) => { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fb; };
    const cur = db.settings.printPrefs || defaults.settings.printPrefs;
    db.settings.printPrefs = {
      marginTop: clamp(p.marginTop, 0, 50, cur.marginTop),
      marginRight: clamp(p.marginRight, 0, 50, cur.marginRight),
      marginBottom: clamp(p.marginBottom, 0, 50, cur.marginBottom),
      marginLeft: clamp(p.marginLeft, 0, 50, cur.marginLeft),
      size: ['A4', 'Letter', 'Legal'].includes(p.size) ? p.size : cur.size,
      orientMode: ['auto', 'landscape', 'portrait'].includes(p.orientMode) ? p.orientMode : cur.orientMode,
      scale: clamp(p.scale, 45, 130, cur.scale),
      fontSize: clamp(p.fontSize, 6.5, 15, cur.fontSize),
      cellPadV: clamp(p.cellPadV, 0.5, 10, cur.cellPadV),
      cellPadH: clamp(p.cellPadH, 1, 12, cur.cellPadH),
      logoHeight: clamp(p.logoHeight, 16, 110, cur.logoHeight),
      showLogo: p.showLogo !== undefined ? !!p.showLogo : cur.showLogo,
      showCompany: p.showCompany !== undefined ? !!p.showCompany : cur.showCompany,
      showAddress: p.showAddress !== undefined ? !!p.showAddress : cur.showAddress,
      showTitle: p.showTitle !== undefined ? !!p.showTitle : cur.showTitle,
      _ts: Number(p._ts) || Date.now()
    };
    await save();
    res.json({ ok: true, printPrefs: db.settings.printPrefs });
  } catch {
    res.status(401).json({ error: 'Unauthorized' });
  }
});
const dateStamp = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
app.get('/api/download-zip', auth, admin, (req, res) => {
  const archMod = require('archiver');
  const opts = { zlib: { level: 6 } };
  const ar = typeof archMod === 'function' ? archMod('zip', opts) : new archMod.ZipArchive(opts);
  res.attachment(`csd-fs-full-site-${dateStamp()}.zip`);
  ar.on('error', e => { if (!res.headersSent) res.status(500).json({ error: e.message }); else res.end(); });
  ar.pipe(res);
  ar.glob('**/*', { cwd: __dirname, ignore: ['node_modules/**', '.git/**', '.aistudio/**', 'public/assets/aistudio/**', 'dist/**', '*.tmp', 'data/*.tmp'], dot: true });
  ar.finalize();
});
app.get('/api/download-update-zip', auth, admin, (req, res) => {
  const archMod = require('archiver');
  const opts = { zlib: { level: 6 } };
  const ar = typeof archMod === 'function' ? archMod('zip', opts) : new archMod.ZipArchive(opts);
  res.attachment(`csd-fs-github-update-${dateStamp()}.zip`);
  ar.on('error', e => { if (!res.headersSent) res.status(500).json({ error: e.message }); else res.end(); });
  ar.pipe(res);

  const codeFiles = [
    'xlsx.js',
    'server.js',
    'public/index.html',
    'public/app.js',
    'public/calc.js',
    'public/features.js',
    'public/i18n.js',
    'public/print-preview.js',
    'public/style.css'
  ];
  codeFiles.forEach(rel => {
    const abs = path.join(__dirname, rel);
    if (fs.existsSync(abs)) ar.file(abs, { name: rel });
  });

  try {
    const srvSrc = fs.readFileSync(path.join(__dirname, 'server.js'), 'utf8');
    const sIdx = srvSrc.indexOf('// ---------- Excel / CSV Template Parser');
    const eIdx = srvSrc.indexOf('// ---------- public (Home page');
    if (sIdx >= 0 && eIdx > sIdx) {
      const snippet = '// Paste this block into your GitHub server.js right after /api/upload (keep your existing Supabase & auth code intact!)\n\n' + srvSrc.slice(sIdx, eIdx);
      ar.append(snippet, { name: 'server-excel-route-ONLY.js' });
    }
  } catch { }

  ar.finalize();
});
app.get('/api/day-export', auth, (req, res) => {
  const date = String(req.query.date || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: 'তারিখ সঠিক নয়' });
  const m = db.months[date.slice(0, 7)] || {};
  const purchases = [];
  Object.values(db.months).forEach(mo => (mo.purchases || []).forEach(p => { if (p.date === date) purchases.push(p); }));
  res.attachment(`csd-fs-daily-${date}.json`);
  res.json({ date, exportedAt: new Date().toISOString(), rates: m.rates || null, sales: (m.sales || {})[date] || null, purchases, letters: db.letters.filter(l => l.date === date) });
});
app.get('/api/download-db', auth, admin, (req, res) => {
  if (!fs.existsSync(FILE)) return res.status(404).json({ error: 'Database not found' });
  res.download(FILE, `csd-fs-database-${dateStamp()}.json`);
});

const DOC_PREFIX = { letter: 'LTR', notice: 'NTC', receipt: 'RCP', ovijog: 'OVJ', invoice: 'INV' };
app.get('/api/letters', auth, (req, res) => res.json(db.letters));
app.post('/api/letters', auth, async (req, res) => {
  const d = req.body || {};
  const dt = d.docType || 'letter';
  if (d.id) {
    const i = db.letters.findIndex(x => x.id === d.id);
    if (i < 0) return res.status(404).json({ error: 'Not found' });
    db.letters[i] = { ...db.letters[i], ...d, updatedAt: new Date().toISOString() };
    await save(); return res.json(db.letters[i]);
  }
  const cnt = db.letters.filter(x => (x.docType || 'letter') === dt).length + 1;
  const rec = {
    ...d,
    id: crypto.randomUUID(),
    docType: dt,
    docNo: d.docNo || `${DOC_PREFIX[dt] || 'DOC'}-${String(cnt).padStart(5, '0')}`,
    createdAt: new Date().toISOString(),
    by: req.user.name
  };
  db.letters.unshift(rec);
  await save(); res.json(rec);
});
app.delete('/api/letters/:id', auth, async (req, res) => {
  db.letters = db.letters.filter(x => x.id !== req.params.id);
  await save(); res.json({ ok: true });
});

/* ===== CHECK PRINTER API ===== */
app.get('/api/cheques', auth, (req, res) => res.json(db.cheques || []));
app.post('/api/cheques', auth, async (req, res) => {
  const d = req.body || {};
  if (!Array.isArray(db.cheques)) db.cheques = [];
  if (d.id) {
    const i = db.cheques.findIndex(x => x.id === d.id);
    if (i >= 0) {
      db.cheques[i] = { ...db.cheques[i], ...d, updatedAt: new Date().toISOString() };
      await save(); return res.json(db.cheques[i]);
    }
  }
  const rec = {
    ...d,
    id: d.id || crypto.randomUUID(),
    status: d.status || 'Issued',
    createdAt: d.createdAt || new Date().toISOString(),
    by: req.user.name
  };
  db.cheques.unshift(rec);
  await save(); res.json(rec);
});
app.delete('/api/cheques/:id', auth, async (req, res) => {
  db.cheques = (db.cheques || []).filter(x => x.id !== req.params.id);
  await save(); res.json({ ok: true });
});
app.get('/api/cheque-calibration', auth, (req, res) => res.json(db.chequeCalibration || null));
app.put('/api/cheque-calibration', auth, async (req, res) => {
  const b = req.body;
  if (!b || typeof b !== 'object') return res.status(400).json({ error: 'Bad calibration data' });
  db.chequeCalibration = b;
  await save(); res.json({ ok: true, calibration: b });
});

app.post('/api/qr-data', auth, async (req, res) => {
  try {
    const QRCode = require('qrcode');
    const text = String((req.body || {}).text || 'CSD Filling Station').slice(0, 600);
    const dataUrl = await QRCode.toDataURL(text, { width: 150, margin: 1, errorCorrectionLevel: 'M' });
    res.json({ dataUrl });
  } catch (e) { res.status(500).json({ error: 'QR generation failed' }); }
});

const SAL_SECTIONS = [
  { id: 'fs', name: 'CSD Filling Station', nameBn: 'সিএসডি ফিলিং স্টেশন' },
  { id: 'workshop', name: 'CSD Trust Automobile Workshop', nameBn: 'সিএসডি ট্রাস্ট অটোমোবাইল ওয়ার্কশপ' },
  { id: 'parts', name: 'CSD Motor Parts Shop', nameBn: 'সিএসডি মোটর পার্টস শপ' },
  { id: 'mt', name: 'CSD MT Section', nameBn: 'সিএসডি এমটি সেকশন' },
  { id: 'security', name: 'CSD Security Section', nameBn: 'সিএসডি সিকিউরিটি সেকশন' }
];
const SAL_SEC_IDS = SAL_SECTIONS.map(s => s.id);
const normSalSec = s => SAL_SEC_IDS.includes(String(s || '')) ? String(s) : 'fs';
const salKey = (ym, sec) => (!sec || sec === 'fs') ? ym : `${ym}__${sec}`;

function blankSalary(ym, sec = 'fs') {
  sec = normSalSec(sec);
  const sInfo = SAL_SECTIONS.find(s => s.id === sec) || SAL_SECTIONS[0];
  const pm = db.salaries[salKey(prevYm(ym), sec)];
  const baseSigs = ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
  const defTitle = sec === 'fs' ? 'Salary Sheet for Contractual Basis Manpower' : `Salary Sheet — ${sInfo.name}`;
  if (pm && Array.isArray(pm.rows)) {
    return {
      title: pm.title || defTitle,
      section: sec,
      note: '',
      houseRentPct: pm.houseRentPct ?? 50,
      signers: Array.isArray(pm.signers) && pm.signers.length ? [...pm.signers] : baseSigs,
      rows: pm.rows.map(r => ({ ...r, deduction: 0, doDays: 0, otherDoDays: 0, arear: '' }))
    };
  }
  return { title: defTitle, section: sec, note: '', houseRentPct: 50, signers: baseSigs, rows: [] };
}
function computeSalaryRows(sal) {
  const pct = num(sal.houseRentPct) || 50;
  const has = v => v !== undefined && v !== null && v !== '';
  const rows = (sal.rows || []).map((r, i) => {
    const days = num(r.days) || 30, basic = num(r.basic);
    const houseRent = has(r.houseRent) ? num(r.houseRent) : (basic * pct / 100);
    const mobile = num(r.mobile), edn = num(r.edn), conveyance = num(r.conveyance), medical = num(r.medical), utility = num(r.utility), experties = num(r.experties);
    const gross = basic + houseRent + mobile + edn + conveyance + medical + utility + experties;
    const doDays = num(r.doDays), otherDoDays = num(r.otherDoDays), totalDo = doDays + otherDoDays;
    const arear = has(r.arear) ? num(r.arear) : ((basic / 30) * totalDo);
    const deduction = num(r.deduction);
    const total = gross + arear - deduction;
    return { ...r, sl: i + 1, days, basic, houseRent, mobile, edn, conveyance, medical, utility, experties, gross, deduction, doDays, otherDoDays, totalDo, arear, total };
  });
  const sumK = k => rows.reduce((a, r) => a + num(r[k]), 0);
  const tot = {
    days: sumK('days'), basic: sumK('basic'), houseRent: sumK('houseRent'), mobile: sumK('mobile'),
    edn: sumK('edn'), conveyance: sumK('conveyance'), medical: sumK('medical'), utility: sumK('utility'),
    experties: sumK('experties'), gross: sumK('gross'), deduction: sumK('deduction'),
    doDays: sumK('doDays'), otherDoDays: sumK('otherDoDays'), totalDo: sumK('totalDo'),
    arear: sumK('arear'), total: sumK('total')
  };
  return { rows, tot };
}
app.get('/api/salary/:ym', auth, okYm, (req, res) => {
  const sec = normSalSec(req.query.sec);
  const key = salKey(req.params.ym, sec);
  res.json(db.salaries[key] || blankSalary(req.params.ym, sec));
});
app.put('/api/salary/:ym', auth, okYm, async (req, res) => {
  const b = req.body || {}, sec = normSalSec(req.query.sec);
  if (!Array.isArray(b.rows)) return res.status(400).json({ error: 'Bad salary data' });
  const key = salKey(req.params.ym, sec);
  db.salaries[key] = { ...b, section: sec }; await save(); res.json({ ok: true });
});
app.post('/api/salary/:ym/copy-prev', auth, okYm, async (req, res) => {
  const sec = normSalSec(req.query.sec);
  const sInfo = SAL_SECTIONS.find(s => s.id === sec) || SAL_SECTIONS[0];
  const pm = db.salaries[salKey(prevYm(req.params.ym), sec)];
  if (!pm || !Array.isArray(pm.rows) || !pm.rows.length) return res.status(404).json({ error: 'Previous month salary sheet not found' });
  const defTitle = sec === 'fs' ? 'Salary Sheet for Contractual Basis Manpower' : `Salary Sheet — ${sInfo.name}`;
  const next = {
    title: pm.title || defTitle,
    section: sec,
    note: '',
    houseRentPct: pm.houseRentPct ?? 50,
    signers: Array.isArray(pm.signers) && pm.signers.length ? [...pm.signers] : ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'],
    rows: pm.rows.map(r => ({ ...r, deduction: 0, doDays: 0, otherDoDays: 0, arear: '' }))
  };
  db.salaries[salKey(req.params.ym, sec)] = next; await save(); res.json(next);
});
app.post('/api/salary/export', auth, async (req, res) => {
  try {
    const b = req.body || {}, ym = /^\d{4}-(0[1-9]|1[0-2])$/.test(b.ym || '') ? b.ym : dateStamp().slice(0, 7);
    const sec = normSalSec(b.sec);
    const sInfo = SAL_SECTIONS.find(s => s.id === sec) || SAL_SECTIONS[0];
    const sal = b.sal && Array.isArray(b.sal.rows) ? b.sal : (db.salaries[salKey(ym, sec)] || blankSalary(ym, sec));
    const wb = await buildXlsx.buildSalaryXlsx(sal, ym, db.settings, sInfo);
    const fileTag = sec === 'fs' ? `Salary-${ym}` : `Salary-${sec}-${ym}`;
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${fileTag}.xlsx"`);
    await wb.xlsx.write(res); res.end();
  } catch (e) { console.error(e); res.status(500).json({ error: 'Salary export failed' }); }
});
app.post('/api/salary/pdf', auth, (req, res) => {
  try {
    const b = req.body || {}, ym = /^\d{4}-(0[1-9]|1[0-2])$/.test(b.ym || '') ? b.ym : dateStamp().slice(0, 7);
    const sec = normSalSec(b.sec);
    const sInfo = SAL_SECTIONS.find(s => s.id === sec) || SAL_SECTIONS[0];
    const sal = b.sal && Array.isArray(b.sal.rows) ? b.sal : (db.salaries[salKey(ym, sec)] || blankSalary(ym, sec));
    const { rows, tot } = computeSalaryRows(sal);
    const { jsPDF } = require('jspdf');
    const autoTable = require('jspdf-autotable').default || require('jspdf-autotable');
    const label = new Date(ym + '-01T00:00:00Z').toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' });
    const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
    const pw = doc.internal.pageSize.getWidth();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
    doc.text(String(sec === 'fs' ? (db.settings.company || sInfo.name) : sInfo.name), pw / 2, 12, { align: 'center' });
    doc.setFontSize(11);
    doc.text(String(sal.title || 'Salary Sheet for Contractual Basis Manpower'), pw / 2, 17, { align: 'center' });
    doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5);
    doc.text(`(For the Month of ${label})`, pw / 2, 22, { align: 'center' });
    const f0 = v => Math.round(num(v)) === num(v) ? num(v).toLocaleString('en-IN') : num(v).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const head = [['Sl', 'ID', 'Employee', 'Position', 'Days', 'Basic', 'House Rent', 'Mobile', 'Edn', 'Conv.', 'Util.', 'Med.', 'Exp.', 'Gross', 'Deduct', 'D/O', 'Oth D/O', 'Tot D/O', 'Arear', 'Net Salary']];
    const body = rows.map(r => [r.sl, r.empId || '', r.name || '', r.position || '', r.days, f0(r.basic), f0(r.houseRent), f0(r.mobile), f0(r.edn), f0(r.conveyance), f0(r.utility), f0(r.medical), f0(r.experties), f0(r.gross), f0(r.deduction), r.doDays, r.otherDoDays, r.totalDo, f0(r.arear), f0(r.total)]);
    body.push(['Total', '', '', '', tot.days, f0(tot.basic), f0(tot.houseRent), f0(tot.mobile), f0(tot.edn), f0(tot.conveyance), f0(tot.utility), f0(tot.medical), f0(tot.experties), f0(tot.gross), f0(tot.deduction), tot.doDays, tot.otherDoDays, tot.totalDo, f0(tot.arear), f0(tot.total)]);
    autoTable(doc, {
      startY: 25, head, body, theme: 'grid',
      styles: { fontSize: 6.8, cellPadding: 1.3, textColor: [0, 0, 0], lineColor: [80, 80, 80], lineWidth: 0.2 },
      headStyles: { fillColor: [217, 226, 243], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
      didParseCell: data => {
        if (data.section === 'body') {
          if (data.column.index >= 4) data.cell.styles.halign = 'right';
          if (data.row.index === body.length - 1) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = [226, 239, 218]; }
        }
      }
    });
    let y = (doc.lastAutoTable ? doc.lastAutoTable.finalY : 160) + 6;
    if (sal.note) { doc.setFont('helvetica', 'bold'); doc.setFontSize(8.5); doc.text(String(sal.note), 14, y); y += 12; }
    else y += 8;
    const sigs = Array.isArray(sal.signers) && sal.signers.length ? sal.signers : ['Account', 'Manager', 'Audit', 'Head of Filling Station', 'CFO', 'DMD', 'MD'];
    const step = (pw - 28) / sigs.length;
    doc.setFont('helvetica', 'bold'); doc.setFontSize(8);
    sigs.forEach((sg, i) => {
      const cx = 14 + i * step + step / 2;
      doc.line(cx - 12, y + 6, cx + 12, y + 6);
      doc.text(String(sg), cx, y + 10, { align: 'center' });
    });
    const buf = Buffer.from(doc.output('arraybuffer'));
    const fileTag = sec === 'fs' ? `Salary-${ym}` : `Salary-${sec}-${ym}`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${fileTag}.pdf"`);
    res.send(buf);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Salary PDF failed' }); }
});

const num = v => Number(v) || 0;
function crud(name, mw = []) {
  app.get('/api/' + name, auth, (q, r) => r.json(db[name]));
  app.post('/api/' + name, auth, ...mw, async (req, res) => {
    const d = req.body || {};
    if (d.id) { const i = db[name].findIndex(x => x.id === d.id); if (i < 0) return res.status(404).json({ error: 'Not found' }); db[name][i] = { ...db[name][i], ...d }; }
    else { d.id = crypto.randomUUID(); db[name].push(d); }
    await save(); res.json(d);
  });
  app.delete('/api/' + name + '/:id', auth, ...mw, async (req, res) => { db[name] = db[name].filter(x => x.id !== req.params.id); await save(); res.json({ ok: true }); });
}
['customers', 'parts', 'services', 'bookings', 'templates', 'padTemplates'].forEach(n => crud(n));
app.get('/api/pad-templates', auth, (q, r) => r.json(db.padTemplates));
app.post('/api/pad-templates', auth, async (req, res) => {
  const d = req.body || {};
  if (d.id) { const i = db.padTemplates.findIndex(x => x.id === d.id); if (i < 0) return res.status(404).json({ error: 'Not found' }); db.padTemplates[i] = { ...db.padTemplates[i], ...d }; }
  else { d.id = crypto.randomUUID(); db.padTemplates.push(d); }
  await save(); res.json(d);
});
app.delete('/api/pad-templates/:id', auth, async (req, res) => { db.padTemplates = db.padTemplates.filter(x => x.id !== req.params.id); await save(); res.json({ ok: true }); });

const docTotal = d => (d.items || []).reduce((s, i) => s + num(i.qty) * num(i.rate), 0);
const normMobile = m => { const d = String(m || '').replace(/\D/g, ''); return d.length === 11 && d.startsWith('01') ? '88' + d : d; };
const fill = (t, v) => String(t || '').replace(/\{(\w+)\}/g, (m, k) => v[k] ?? '');
async function sendSms(to, text, meta = {}) {
  const s = db.settings.sms || {};
  const rec = { id: crypto.randomUUID(), at: new Date().toISOString(), to, text, ...meta };
  if (!s.url) rec.status = 'LOGGED ONLY (gateway URL সেট করা নেই)';
  else {
    try { const r = await fetch(s.url.split('{to}').join(encodeURIComponent(to)).split('{msg}').join(encodeURIComponent(text))); rec.status = r.ok ? 'SENT' : 'FAILED ' + r.status; }
    catch (e) { rec.status = 'FAILED ' + e.message; }
  }
  db.smsLog.unshift(rec); db.smsLog = db.smsLog.slice(0, 300); await save(); return rec;
}
function dueList() {
  const g = {};
  db.docs.filter(d => d.type === 'invoice' && docTotal(d) - num(d.paid) > 0.5).forEach(d => {
    const cu = db.customers.find(c => c.id === d.customerId);
    const mobile = normMobile(d.mobile || cu?.mobile), key = d.customerId || mobile || d.customer;
    if (!g[key]) g[key] = { key, name: d.customer || cu?.name || '', mobile, due: 0, count: 0, reg: d.reg || '', last: db.smsMeta[key] || null };
    g[key].due += docTotal(d) - num(d.paid); g[key].count++;
  });
  return Object.values(g);
}
async function runReminders(force) {
  const s = db.settings.sms, tpl = db.templates.find(t => t.id === s.dueTemplate) || db.templates[0]; let sent = 0;
  for (const x of dueList()) {
    if (!x.mobile) continue;
    if (!force && x.last && Date.now() - new Date(x.last).getTime() < num(s.intervalDays || 7) * 864e5) continue;
    const rec = await sendSms(x.mobile, fill(tpl?.text, { name: x.name, reg: x.reg, due: x.due.toFixed(2), company: db.settings.company }), { kind: 'due', name: x.name });
    if (String(rec.status).startsWith('FAILED')) continue;
    db.smsMeta[x.key] = new Date().toISOString(); sent++;
  }
  await save(); return sent;
}
setInterval(() => { if (db.settings.sms?.auto) runReminders(false).catch(console.error); }, 60 * 60 * 1000);

const isDate = x => /^\d{4}-\d{2}-\d{2}$/.test(x || '');
const okRange = (f, t) => isDate(f) && isDate(t) && f <= t && (new Date(t) - new Date(f)) <= 1100 * 864e5;
const validM = b => b && b.rates && b.opening && b.opening.octane && b.opening.diesel && b.onGround && b.prevAdj && Array.isArray(b.purchases) && b.sales && typeof b.sales === 'object';
function buildPeriod(from, to) {
  const months = []; const end = new Date(to.slice(0, 7) + '-01T00:00:00Z');
  for (let c = new Date(from.slice(0, 7) + '-01T00:00:00Z'); c <= end; c.setUTCMonth(c.getUTCMonth() + 1)) months.push(c.toISOString().slice(0, 7));
  const get = ym => db.months[ym] || blankMonth(ym), first = get(months[0]), last = get(months[months.length - 1]);
  const M = { rates: { ...last.rates }, opening: JSON.parse(JSON.stringify(first.opening)), poCharge: 0, motorCogs: 0, motorExp: 0, onGround: { octane: 0, diesel: 0 }, prevAdj: { ...first.prevAdj }, purchases: [], sales: {} };
  months.forEach((ym, i) => {
    const m = get(ym), dim = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate(), pad = x => String(x).padStart(2, '0');
    const a = ym === from.slice(0, 7) ? from : ym + '-01', b = ym === to.slice(0, 7) ? to : ym + '-' + pad(dim);
    const frac = ((new Date(b) - new Date(a)) / 864e5 + 1) / dim, inR = d => d >= from && d <= to, before = d => i === 0 && d >= ym + '-01' && d < from;
    M.poCharge += num(m.poCharge) * frac; M.motorCogs += num(m.motorCogs) * frac; M.motorExp += num(m.motorExp) * frac;
    (m.purchases || []).forEach(p => { if (inR(p.date)) M.purchases.push(p); if (before(p.date)) { M.opening.octane.ltr = num(M.opening.octane.ltr) + num(p.oLtr); M.opening.diesel.ltr = num(M.opening.diesel.ltr) + num(p.dLtr); } });
    Object.entries(m.sales || {}).forEach(([d, x]) => { if (inR(d)) M.sales[d] = { ...x, _r: m.rates }; if (before(d)) { M.opening.octane.ltr = num(M.opening.octane.ltr) - num(x.oct); M.opening.diesel.ltr = num(M.opening.diesel.ltr) - num(x.dsl); } });
  });
  if (to === months[months.length - 1] + '-' + String(new Date(+to.slice(0, 4), +to.slice(5, 7), 0).getDate()).padStart(2, '0')) M.onGround = { ...last.onGround };
  if (months.length === 1 && from === months[0] + '-01' && to === months[0] + '-' + String(new Date(+to.slice(0, 4), +to.slice(5, 7), 0).getDate()).padStart(2, '0')) {
    if (first.closingOverride) M.closingOverride = { ...first.closingOverride };
    if (first.gpShortage) M.gpShortage = { ...first.gpShortage };
    if (first.gpCustom) M.gpCustom = { ...first.gpCustom };
    if (first.motorClosing !== undefined) M.motorClosing = first.motorClosing;
    if (first.mpStock) M.mpStock = { ...first.mpStock };
    M._prevMpClosing = prevMpClosingFor(months[0]);
    if (first.customSheets) M.customSheets = first.customSheets;
  } else {
    let openVal = '', openFound = false, purSum = 0, hasPur = false;
    months.forEach(ym => {
      const m = get(ym), ms = m.mpStock || {};
      const hasVal = v => v !== undefined && v !== null && v !== '';
      const hasAny = hasVal(ms.opening) || hasVal(ms.purchases) || hasVal(ms.totalStock) || hasVal(ms.totalSale) || hasVal(ms.closing)
        || Object.values(m.sales || {}).some(x => num(x.mTbl) + num(x.mEbl) + num(x.mCity) + num(x.mBq) + num(x.mCredit) + num(x.mCash) > 0);
      if (!openFound && hasAny) {
        openFound = true;
        openVal = hasVal(ms.opening) ? num(ms.opening) : prevMpClosingFor(ym);
      }
      if (hasVal(ms.purchases)) { hasPur = true; purSum += num(ms.purchases); }
    });
    if (openFound || hasPur) {
      M.mpStock = { opening: openFound ? openVal : '', purchases: hasPur ? purSum : '', totalStock: '', totalSale: '', closing: '' };
    }
    M._prevMpClosing = prevMpClosingFor(months[0]);
  }
  return M;
}
app.get('/api/period', auth, (req, res) => { const { from, to } = req.query; if (!okRange(from, to)) return res.status(400).json({ error: 'Bad range' }); res.json({ M: buildPeriod(from, to) }); });
app.post('/api/export', auth, async (req, res) => {
  try {
    const b = req.body || {}; let period;
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(b.ym || '')) period = b.ym; else if (okRange(b.from, b.to)) period = { from: b.from, to: b.to }; else return res.status(400).json({ error: 'Bad period' });
    const M = validM(b.M) ? b.M : typeof period === 'string' ? (db.months[period] || blankMonth(period)) : buildPeriod(b.from, b.to);
    const wb = await buildXlsx(M, period, db.settings, Array.isArray(b.sheets) ? b.sheets : null, { hideCols: b.hideCols || {}, hideRows: b.hideRows || {}, spFilter: b.spFilter || 'both' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', 'attachment; filename="CSD-Audit.xlsx"');
    await wb.xlsx.write(res); res.end();
  } catch (e) { console.error(e); res.status(500).json({ error: 'Export failed' }); }
});
app.post('/api/export-pdf', auth, (req, res) => {
  try {
    const b = req.body || {}; let period;
    if (/^\d{4}-(0[1-9]|1[0-2])$/.test(b.ym || '')) period = b.ym; else if (okRange(b.from, b.to)) period = { from: b.from, to: b.to }; else return res.status(400).json({ error: 'Bad period' });
    const M = validM(b.M) ? b.M : typeof period === 'string' ? (db.months[period] || blankMonth(period)) : buildPeriod(b.from, b.to);
    const { jsPDF } = require('jspdf');
    const autoTable = require('jspdf-autotable').default || require('jspdf-autotable');
    const rawSheet = String(b.sheet || 'p');
    const spFilter = ['fs', 'mp', 'both'].includes(b.spFilter) ? b.spFilter : 'both';
    const label = typeof period === 'string' ? new Date(period + '-01T00:00:00Z').toLocaleString('en-US', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : `${period.from} to ${period.to}`;
    let title = 'Report', H = [], allRows = [], extra = null, extraBoxes = null, gpNoteBoxes = null, spModel = null, mpModel = null, orient = 'landscape';

    if (rawSheet.startsWith('custom_')) {
      const cid = rawSheet.slice(7);
      const cs = (db.settings.customSheets || []).find(x => x.id === cid);
      if (!cs) return res.status(404).json({ error: 'Custom sheet not found' });
      title = cs.name || 'Custom Sheet';
      const cols = cs.columns || [];
      H = cols.map(c => c.title || c.key);
      const rData = (M.customSheets && Array.isArray(M.customSheets[cid])) ? M.customSheets[cid] : [];
      const evalRows = rData.map((rObj, idx) => {
        const vals = Calc.evalCustomRow(cols, rObj, idx + 5);
        return { c: cols.map((col, ci) => vals[Calc.colIndexToLetter(ci + 1)]) };
      });
      allRows = [...evalRows];
      if (evalRows.length && cols.some(c => c.total)) {
        const totRow = cols.map((col, ci) => ci === 0 ? 'Total' : (col.total ? evalRows.reduce((a, r) => a + num(r.c[ci]), 0) : ''));
        allRows.push({ c: totRow, tot: 1 });
      }
      orient = H.length > 7 ? 'landscape' : 'portrait';
    } else {
      const k = (Calc.ORDER.includes(rawSheet) || rawSheet === 'mp') ? rawSheet : 'p';
      const model = Calc.sheetsModel(M, period), m = model[k];
      H = Calc.getHeads(k, db.settings);
      title = k === 'mp' ? 'Motor Parts Daily Sale & Profit Report' : Calc.getTitle(k, db.settings, 'en');
      allRows = [...m.rows, ...(m.foot || []).map(f => ({ ...f, tot: 1 }))];
      extra = m.extra;
      extraBoxes = m.extraBoxes;
      gpNoteBoxes = k === 'g' ? m.noteBoxes : null;
      spModel = k === 'sp' ? m : null;
      mpModel = k === 'mp' ? m : null;
      orient = (k === 'b' || k === 'm' || k === 'sp') ? 'portrait' : 'landscape';
    }

    const doc = new jsPDF({ orientation: orient, unit: 'mm', format: 'a4' });
    const pw = doc.internal.pageSize.getWidth();
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
    doc.text(String(db.settings.company || 'CSD Filling Station'), pw / 2, 13, { align: 'center' });
    let y = 18;
    if (db.settings.address) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      doc.text(String(db.settings.address), pw / 2, y, { align: 'center' });
      y += 5;
    }
    const spTag = rawSheet === 'sp' ? (spFilter === 'fs' ? ' (CSD Filling Station)' : spFilter === 'mp' ? ' (Motor Parts Shop)' : '') : '';
    doc.setFont('helvetica', 'bold'); doc.setFontSize(11);
    doc.text(`${title}${spTag} — ${label}`, pw / 2, y, { align: 'center' });
    const isIntCol = i => i === 0 && !['g', 's', 'b', 'sp'].includes(rawSheet) && !rawSheet.startsWith('custom_');
    const fmt = (v, i) => typeof v === 'number' ? (isIntCol(i) ? String(v) : v.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })) : String(v ?? '');
    const fmtAcctPdf = v => { const x = +v || 0; if (Math.abs(x) < 0.005) return '-'; return x < 0 ? `(${fmt(Math.abs(x), 2)})` : fmt(x, 2); };

    if (rawSheet === 'mp' && mpModel) {
      const mpHead = [
        [
          { content: 'Info', colSpan: 2, styles: { halign: 'center', fillColor: [217, 226, 243] } },
          { content: 'CSD Motor Parts', colSpan: 7, styles: { halign: 'center', fillColor: [226, 239, 218] } },
          { content: H[9] || 'Cost of Goods Sold', rowSpan: 2, styles: { halign: 'center', valign: 'middle', fillColor: [217, 226, 243] } },
          { content: H[10] || 'Total Profit', rowSpan: 2, styles: { halign: 'center', valign: 'middle', fillColor: [217, 226, 243] } },
          { content: H[11] || 'Rmk', rowSpan: 2, styles: { halign: 'center', valign: 'middle', fillColor: [217, 226, 243] } }
        ],
        [H[0], H[1], H[2], H[3], H[4], H[5], H[6], H[7], H[8]],
        Calc.SUB_KEYS.mp
      ];
      const mpBody = [
        ...mpModel.rows.map(r => r.c.map((v, i) => {
          if (i === 0) return String(v);
          if (i === 1) {
            const d = new Date(String(v) + 'T00:00:00Z');
            return isNaN(d.getTime()) ? String(v) : `${d.getUTCDate()}-${d.toLocaleString('en-US', { month: 'short', timeZone: 'UTC' })}-${String(d.getUTCFullYear()).slice(2)}`;
          }
          if (i === 11) return String(v ?? '');
          return (v === '' || v === null || v === undefined) ? '' : fmt(v, i);
        })),
        ...mpModel.foot.map(f => f.c.map((v, i) => i === 0 ? String(v) : (i === 1 || i === 11 ? '' : fmt(v, i))))
      ];
      autoTable(doc, {
        startY: y + 4,
        head: mpHead,
        body: mpBody,
        theme: 'grid',
        styles: { fontSize: 6.8, cellPadding: 1.2, textColor: [0, 0, 0], lineColor: [60, 60, 60], lineWidth: 0.2 },
        headStyles: { fillColor: [217, 226, 243], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center', valign: 'middle' },
        didParseCell: data => {
          if (data.section === 'head' && data.row.index === 2) {
            data.cell.styles.fillColor = [242, 244, 248];
            data.cell.styles.fontSize = 6;
          }
          if (data.section === 'body') {
            const isFoot = data.row.index >= mpModel.rows.length;
            const isTot = data.row.index === mpModel.rows.length;
            const isAvg = data.row.index === mpModel.rows.length + 1;
            if (data.column.index === 0 || data.column.index === 1) data.cell.styles.halign = 'center';
            else if (data.column.index >= 2 && data.column.index <= 10) data.cell.styles.halign = 'right';
            if (!isAvg && [8, 9, 10].includes(data.column.index) && !isTot) data.cell.styles.textColor = [0, 0, 200];
            if (isTot && [9, 10].includes(data.column.index)) data.cell.styles.textColor = [0, 0, 200];
            if (isFoot) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = isTot ? [226, 239, 218] : [242, 244, 248]; }
          }
        }
      });
      const sum = mpModel.summary;
      const stk = mpModel.stockSummary || { opening: 0, purchases: 0, totalStock: 0, sale: sum.totalSale, closing: 0 };
      let sumY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 40) + 8;
      if (sumY > doc.internal.pageSize.getHeight() - 52) { doc.addPage(); sumY = 20; }
      const sumW = 104, gapW = 12;
      const totalBoxW = sumW * 2 + gapW;
      const leftStart = (pw - totalBoxW) / 2;
      const rightStart = leftStart + sumW + gapW;
      autoTable(doc, {
        startY: sumY,
        head: [[{ content: 'SUMMARY', colSpan: 3, styles: { halign: 'center', fillColor: [15, 81, 50], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 10 } }]],
        body: [
          ['Total Sale', '=', fmt(sum.totalSale, 2)],
          ['Cost of Goods Sold', '=', fmt(sum.cogs, 2)],
          ['Gross Profit', '=', fmt(sum.grossProfit, 2)],
          ['Expenditure', '=', fmt(sum.expenditure, 2)],
          ['Net Profit', '=', fmt(sum.netProfit, 2)]
        ],
        theme: 'grid',
        tableWidth: sumW,
        margin: { left: leftStart },
        styles: { fontSize: 8.5, fontStyle: 'bold', cellPadding: 2.2, textColor: [15, 23, 42], lineColor: [15, 81, 50], lineWidth: 0.45 },
        columnStyles: { 0: { cellWidth: 56, halign: 'left' }, 1: { cellWidth: 11, halign: 'center', textColor: [15, 81, 50] }, 2: { cellWidth: 37, halign: 'right' } },
        didParseCell: data => {
          if (data.section === 'body') {
            if (data.row.index === 2) data.cell.styles.fillColor = [231, 243, 236];
            if (data.row.index === 4) { data.cell.styles.fillColor = [187, 247, 208]; data.cell.styles.textColor = [5, 46, 22]; }
          }
        }
      });
      autoTable(doc, {
        startY: sumY,
        head: [[{ content: 'Summary', colSpan: 3, styles: { halign: 'center', fillColor: [30, 58, 138], textColor: [255, 255, 255], fontStyle: 'bold', fontSize: 10 } }]],
        body: [
          ['Opening Stock Value', '=', fmt(stk.opening, 2)],
          ['Purchases Value', '=', fmt(stk.purchases, 2)],
          ['Total Stock Value', '=', fmt(stk.totalStock, 2)],
          ['Total Sale', '=', fmt(stk.sale, 2)],
          ['Closing Stock Value', '=', fmt(stk.closing, 2)]
        ],
        theme: 'grid',
        tableWidth: sumW,
        margin: { left: rightStart },
        styles: { fontSize: 8.5, fontStyle: 'bold', cellPadding: 2.2, textColor: [15, 23, 42], lineColor: [30, 58, 138], lineWidth: 0.45 },
        columnStyles: { 0: { cellWidth: 56, halign: 'left' }, 1: { cellWidth: 11, halign: 'center', textColor: [30, 58, 138] }, 2: { cellWidth: 37, halign: 'right' } },
        didParseCell: data => {
          if (data.section === 'body') {
            if (data.row.index === 2) data.cell.styles.fillColor = [219, 234, 254];
            if (data.row.index === 4) { data.cell.styles.fillColor = [191, 219, 254]; data.cell.styles.textColor = [23, 37, 84]; }
          }
        }
      });
    } else if (rawSheet === 'sp' && spModel) {
      let curY = y + 5;
      const drawSpBoxPdf = (boxRows, withHead) => {
        autoTable(doc, {
          startY: curY,
          head: withHead ? [H] : undefined,
          body: boxRows.map(r => r.c.map((v, i) => fmt(v, i))),
          theme: 'grid',
          styles: { fontSize: 8.8, cellPadding: 2, textColor: [0, 0, 0], lineColor: [80, 80, 80], lineWidth: 0.25 },
          headStyles: { fillColor: [217, 226, 243], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
          didParseCell: data => {
            if (data.section === 'body') {
              const r = boxRows[data.row.index];
              if (r && r.sec) {
                data.cell.styles.fontStyle = 'bold';
                data.cell.styles.fillColor = [242, 244, 248];
              } else {
                if (r && typeof r.c[data.column.index] === 'number') data.cell.styles.halign = 'right';
                if (r && r.tot) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = [226, 239, 218]; }
              }
            }
          }
        });
        curY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : curY + 20) + 6;
      };
      if (spFilter === 'both' || spFilter === 'fs') drawSpBoxPdf(spModel.fsRows, true);
      if (spFilter === 'both' || spFilter === 'mp') drawSpBoxPdf(spModel.mpRows, true);
      if (spFilter === 'both') drawSpBoxPdf(spModel.summaryRows, false);
    } else {
      const mainPdfRows = rawSheet === 'g' ? allRows.filter(r => r.x < 18) : allRows;
      const pdfCols = rawSheet === 'p' ? H.map((_, i) => i).filter(i => i < 14) : H.map((_, i) => i);
      const pdfH = pdfCols.map(i => H[i]);
      autoTable(doc, {
        startY: y + 4,
        head: [pdfH],
        body: mainPdfRows.map(r => pdfCols.map(i => r.gap ? '' : fmt(r.c[i], i))),
        theme: 'grid',
        styles: { fontSize: pdfH.length > 14 ? 6.2 : pdfH.length > 9 ? 7.2 : 8.5, cellPadding: 1.4, textColor: [0, 0, 0], lineColor: [80, 80, 80], lineWidth: 0.2 },
        headStyles: { fillColor: [217, 226, 243], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
        didParseCell: data => {
          if (data.section === 'body') {
            const r = mainPdfRows[data.row.index];
            if (r && r.gap) { data.cell.styles.fillColor = [255, 255, 255]; data.cell.styles.minCellHeight = 4; }
            else {
              if (r && typeof r.c[pdfCols[data.column.index]] === 'number') data.cell.styles.halign = 'right';
              if (r && r.tot) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = [226, 239, 218]; }
              else if (r && r.sec) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = [242, 244, 248]; }
            }
          }
        }
      });
      if (gpNoteBoxes) {
        let noteY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 20) + 6;
        doc.setFont('helvetica', 'bold'); doc.setFontSize(9);
        doc.text('Note:', 14, noteY);
        noteY += 2;
        const drawNoteBoxPdf = box => {
          autoTable(doc, {
            startY: noteY,
            head: [box.head],
            body: box.rows.map(r => r.c.map((v, i) => {
              if (i === 0) return String(v ?? '');
              if (v === '' || v === null || v === undefined) return '-';
              const isAcct = (r.acct && r.acct.includes(i)) || i !== 2;
              return typeof v === 'number' ? (isAcct ? fmtAcctPdf(v) : fmt(v, i)) : String(v);
            })),
            theme: 'grid',
            tableWidth: (pw - 28) * 0.52,
            margin: { left: 14 },
            styles: { fontSize: 7.5, cellPadding: 1.4, textColor: [0, 0, 0], lineColor: [80, 80, 80], lineWidth: 0.2 },
            headStyles: { fillColor: [217, 226, 243], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
            didParseCell: data => {
              if (data.section === 'body') {
                const r = box.rows[data.row.index];
                if (data.column.index > 0) data.cell.styles.halign = 'right';
                if (r && r.tot) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = [226, 239, 218]; }
              }
            }
          });
          noteY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : noteY + 12) + 4;
        };
        drawNoteBoxPdf(gpNoteBoxes.box1);
        drawNoteBoxPdf(gpNoteBoxes.box2);
      }
    }
    if (extraBoxes) {
      const boxY = (doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 20) + 6;
      const drawBoxPdf = (box, leftMargin) => autoTable(doc, {
        startY: boxY,
        head: [[box.title, box.unit || 'Tk.']],
        body: box.rows.map(rw => [rw.label, fmtAcctPdf(rw.val)]),
        theme: 'grid',
        tableWidth: 96,
        margin: { left: leftMargin },
        styles: { fontSize: 8, cellPadding: 1.6, textColor: [0, 0, 0], lineColor: [40, 40, 40], lineWidth: 0.3 },
        headStyles: { fillColor: [242, 244, 248], textColor: [0, 0, 0], fontStyle: 'bold', halign: 'center' },
        didParseCell: data => {
          if (data.section === 'body') {
            if (data.column.index === 1) data.cell.styles.halign = 'right';
            if (data.row.index === 4) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = [226, 239, 218]; }
          }
        }
      });
      drawBoxPdf(extraBoxes.diesel, 35);
      drawBoxPdf(extraBoxes.octane, 155);
    } else if (extra) {
      autoTable(doc, {
        startY: (doc.lastAutoTable ? doc.lastAutoTable.finalY : y + 20) + 6,
        head: [['Shortage / Surplus', 'OCTANE', 'DIESEL']],
        body: extra.map(r => [r[0], fmt(r[1], 1), fmt(r[2], 2)]),
        theme: 'grid',
        tableWidth: 130,
        styles: { fontSize: 8, cellPadding: 1.5, textColor: [0, 0, 0], lineColor: [80, 80, 80], lineWidth: 0.2 },
        headStyles: { fillColor: [217, 226, 243], textColor: [0, 0, 0], fontStyle: 'bold' },
        didParseCell: data => {
          if (data.section === 'body' && data.column.index > 0) data.cell.styles.halign = 'right';
          if (data.section === 'body' && data.row.index === 4) { data.cell.styles.fontStyle = 'bold'; data.cell.styles.fillColor = [226, 239, 218]; }
        }
      });
    }
    const buf = Buffer.from(doc.output('arraybuffer'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${title.replace(/[^\w\- ]+/g, '_')}.pdf"`);
    res.send(buf);
  } catch (e) { console.error(e); res.status(500).json({ error: 'PDF export failed' }); }
});

app.post('/api/letter-pdf', auth, (req, res) => {
  try {
    const L = req.body || {};
    const { jsPDF } = require('jspdf');
    const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
    const margin = 18;
    let y = margin;
    const pw = doc.internal.pageSize.getWidth();
    const maxW = pw - margin * 2;
    const company = db.settings.company || 'CSD Filling Station';
    doc.setFont('helvetica', 'bold'); doc.setFontSize(14);
    doc.text(String(company), pw / 2, y, { align: 'center' }); y += 6;
    if (db.settings.address) {
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      const lines = doc.splitTextToSize(String(db.settings.address), maxW);
      doc.text(lines, pw / 2, y, { align: 'center' }); y += lines.length * 4 + 2;
    }
    doc.setDrawColor(30, 58, 138); doc.setLineWidth(0.6);
    doc.line(margin, y, pw - margin, y); y += 8;
    const badge = (L.docType || 'letter').toUpperCase();
    if (badge !== 'LETTER') {
      doc.setFont('helvetica', 'bold'); doc.setFontSize(12);
      doc.text(badge, pw / 2, y, { align: 'center' }); y += 8;
    }
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10);
    if (L.docNo) { doc.text(`Ref: ${L.docNo}`, margin, y); }
    if (L.date) { doc.text(`Date: ${L.date}`, pw - margin, y, { align: 'right' }); }
    y += 8;
    if (L.to) { doc.setFont('helvetica', 'bold'); doc.text(`To: ${L.to}`, margin, y); y += 5; doc.setFont('helvetica', 'normal'); }
    if (L.post) { doc.text(String(L.post), margin, y); y += 5; }
    if (L.subject) { doc.setFont('helvetica', 'bold'); const sl = doc.splitTextToSize(`Subject: ${L.subject}`, maxW); doc.text(sl, margin, y); y += sl.length * 5 + 3; doc.setFont('helvetica', 'normal'); }
    const body = String(L.body || '').replace(/\r/g, '');
    if (body) {
      const bl = doc.splitTextToSize(body, maxW);
      for (const line of bl) {
        if (y > 270) { doc.addPage(); y = margin; }
        doc.text(line, margin, y); y += 5;
      }
    }
    y += 12;
    (L.signers || []).forEach((s, i) => {
      if (y > 260) { doc.addPage(); y = margin; }
      const x = margin + (i % 2) * (maxW / 2);
      if (i % 2 === 0 && i > 0) y += 28;
      doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
      doc.text(String(s.name || ''), x, y);
      doc.text(String(s.post || ''), x, y + 4);
    });
    const buf = Buffer.from(doc.output('arraybuffer'));
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="${(L.docNo || L.docType || 'document').replace(/[^\w\-]+/g, '_')}.pdf"`);
    res.send(buf);
  } catch (e) { console.error(e); res.status(500).json({ error: 'Letter PDF failed' }); }
});

const printCache = new Map();
const PRINT_STYLE = `@page{size:__SIZE__ __ORIENT__;margin:__MARGIN__}body{font-family:system-ui,-apple-system,"Noto Sans Bengali",sans-serif;margin:0;padding:0;color:#000;background:#e2e8f0}.ps{page-break-after:always}.ps:last-child{page-break-after:auto}.ps h2{font-size:15px;margin:0 0 8px;text-align:center}.ps .ph1{display:flex;flex-direction:column;gap:3px;align-items:center;justify-content:center;text-align:center;margin-bottom:6px}.ps .ph1 img{height:42px}table{width:100%;border-collapse:collapse;font-size:9.5px}th,td{padding:3px 4px;border:1px solid #444}th{background:#d9e2f3;text-align:center}tr.tot td{font-weight:800;background:#e2efda}tr.bs-sec td,tr.bs-sec th{font-weight:700;background:#f2f4f8}tr.gap-row td{border-left:none!important;border-right:none!important;height:10px;background:#fff!important}.g-fs{background:#ddebf7!important}.g-ps{background:#e2efda!important}.sub-k th{background:#f2f4f8;font-size:8.5px;font-weight:700}.gp-note-wrap{margin-top:10px}.gp-note-title{font-weight:700;text-decoration:underline;margin-bottom:4px;text-align:left;font-size:10px}.gp-note-gap{height:10px}.gp-note-tbl{width:54%!important;margin:0!important}.gp-note-tbl th,.gp-note-tbl thead th{text-align:center!important}.stock-extra-grid{display:flex;gap:24px;justify-content:center;margin-top:12px}.stock-extra-tbl{width:auto!important;min-width:250px;border:1.5px solid #000}.stock-extra-tbl th{background:#f2f4f8}.stock-extra-tbl td:first-child{font-weight:600}.stock-extra-tbl td.n{text-align:right;font-weight:600}.mp-sum-wrap{margin-top:16px;display:flex;justify-content:center;gap:18px}.mp-sum-card{width:320px;border:2.5px solid #0f5132;overflow:hidden}.mp-sum-card.mp-sum-stock{border-color:#1e3a8a}.mp-sum-title{background:#0f5132;color:#fff;text-align:center;text-decoration:underline;font-weight:900;font-size:11px;padding:5px 8px}.mp-sum-card.mp-sum-stock .mp-sum-title{background:#1e3a8a}.mp-sum-tbl{width:100%!important;border-collapse:collapse}.mp-sum-tbl td{font-weight:700;padding:4px 7px}.mp-eq{text-align:center;width:26px}.mp-blue{color:#0000cc}.sal-sigs{display:flex;justify-content:space-between;gap:10px;margin-top:36px;padding:0 10px}.sal-sigs div{text-align:center;min-width:85px;border-top:1px solid #000;padding-top:4px;font-size:10px;font-weight:700}@media print{body{padding:0;background:#fff}.no-pr{display:none!important}tr.tot td,th,tr.bs-sec td,tr.bs-sec th,.g-fs,.g-ps,.mp-sum-title,.mp-sub-tot td,.mp-sum-card{-webkit-print-color-adjust:exact;print-color-adjust:exact}}`;
const safeJson = v => JSON.stringify(v).replace(/</g, '\\u003c');
const renderPrintPreviewPage = ({ html, orient, size, margin, title, token, lang }) => {
  const css = PRINT_STYLE.replace('__SIZE__', size).replace('__ORIENT__', orient).replace('__MARGIN__', margin);
  const payload = safeJson({ html, defaultOrient: orient, token: token || '', lang: lang === 'bn' ? 'bn' : 'en', initPrefs: db.settings.printPrefs || {} });
  return `<!DOCTYPE html><html><head><meta charset="utf-8"><title>${String(title || 'Print').replace(/[<>&"]/g, '')}</title><style>${css}</style></head><body><div id="ppApp"></div><script src="/print-preview.js"></script><script>PrintStudio.mount(document.getElementById('ppApp'), ${payload});</script></body></html>`;
};
app.post('/api/print-view', auth, (req, res) => {
  const { html, orient, size, margin, title, lang } = req.body || {};
  if (!html) return res.status(400).json({ error: 'Missing html' });
  const id = crypto.randomBytes(16).toString('hex');
  printCache.set(id, { html: String(html), orient: orient === 'portrait' ? 'portrait' : 'landscape', size: ['A4', 'Letter', 'Legal'].includes(size) ? size : 'A4', margin: ['8mm', '10mm', '15mm'].includes(margin) ? margin : '5mm', title: String(title || 'Print'), lang: lang === 'bn' ? 'bn' : 'en', exp: Date.now() + 300000 });
  for (const [k, v] of printCache) if (v.exp < Date.now()) printCache.delete(k);
  res.json({ url: '/api/print-view/' + id });
});
app.get('/api/print-view/:id', (req, res) => {
  const item = printCache.get(req.params.id);
  if (!item || item.exp < Date.now()) return res.status(404).send('Print link expired. Please click Print again.');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(renderPrintPreviewPage(item));
});
const renderChequePrintPage = ({ html, wMm, hMm, title, lang }) => {
  const w = Math.max(100, Math.min(300, Number(wMm) || 190.5));
  const h = Math.max(50, Math.min(180, Number(hMm) || 88.9));
  const isBn = lang === 'bn';
  const safeTitle = String(title || 'Print Cheque').replace(/[<>&"]/g, '');
  return `<!DOCTYPE html>
<html>
<head>
<meta charset="utf-8">
<title>${safeTitle}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Courier+Prime:wght@400;700&family=EB+Garamond:wght@400;600;700&family=JetBrains+Mono:wght@400;600;700&family=Noto+Sans+Bengali:wght@400;500;600;700;800&family=Playfair+Display:wght@400;600;700&display=swap">
<style id="chkPageStyle">@page{size:${w}mm ${h}mm;margin:0mm!important}</style>
<style>
  *{box-sizing:border-box}
  html,body{margin:0;padding:0}
  body{background:#e2e8f0;font-family:system-ui,-apple-system,"Noto Sans Bengali",sans-serif;color:#0f172a}
  .bar{position:sticky;top:0;z-index:50;background:#fff;border-bottom:1px solid #cbd5e1;box-shadow:0 2px 10px rgba(15,23,42,.08);padding:10px 16px;display:flex;flex-wrap:wrap;align-items:center;gap:10px}
  .grp{display:inline-flex;align-items:center;gap:6px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:7px;padding:4px 8px;font-size:12px;font-weight:600}
  .grp select,.grp input{border:1px solid #cbd5e1;border-radius:5px;padding:3px 6px;font-size:12px;background:#fff;color:#0f172a}
  .grp input{width:54px;text-align:center}
  .btn{padding:7px 14px;border-radius:7px;border:1px solid #cbd5e1;background:#fff;color:#0f172a;font-weight:700;font-size:13px;cursor:pointer}
  .btn.pri{background:#0f5132;border-color:#0f5132;color:#fff}
  .btn.pri:hover{background:#0b3d25}
  .btn.cancel{border-color:#fca5a5;color:#dc2626}
  .btn.cancel:hover{background:#fef2f2}
  .stage{padding:26px 16px;display:flex;justify-content:center;align-items:flex-start;min-height:calc(100vh - 60px)}
  .sheet{background:#fff;box-shadow:0 8px 30px rgba(15,23,42,.18);position:relative;overflow:hidden;border:1px solid #cbd5e1}
  .sheet.a4{width:210mm;height:297mm}
  .sheet.a4l{width:297mm;height:210mm}
  .sheet.leaf{width:${w}mm;height:${h}mm}
  .chk-print-leaf{position:relative;overflow:hidden;box-sizing:border-box;margin:0;padding:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .chk-pr-el{position:absolute;margin:0;padding:0;border:0;line-height:1;color:#000;white-space:nowrap;box-sizing:border-box}
  @media print{
    html,body{margin:0!important;padding:0!important;background:#fff!important}
    .bar{display:none!important}
    .stage{padding:0!important;margin:0!important;display:block!important;min-height:0!important}
    .sheet{box-shadow:none!important;border:none!important;margin:0!important}
    .chk-print-leaf,.chk-bg-leaf{-webkit-print-color-adjust:exact!important;print-color-adjust:exact!important}
  }
</style>
</head>
<body>
  <div class="bar">
    <strong style="font-size:14px">${safeTitle}</strong>
    <div class="grp">
      <label>${isBn ? 'পেপার:' : 'Page:'}</label>
      <select id="szSel">
        <option value="leaf">${isBn ? `চেক পাতা (${w}×${h} mm)` : `Cheque Leaf (${w}×${h} mm)`}</option>
        <option value="a4-tl">${isBn ? 'A4 পোর্ট্রেট — বামে (1:1)' : 'A4 Portrait — Top-Left'}</option>
        <option value="a4-center">${isBn ? 'A4 পোর্ট্রেট — মাঝখানে (Center)' : 'A4 Portrait — Top-Center'}</option>
        <option value="a4l-center">${isBn ? 'A4 ল্যান্ডস্কেপ — মাঝখানে (Center)' : 'A4 Landscape — Top-Center'}</option>
      </select>
    </div>
    <div class="grp"><label>X (mm):</label><input type="number" step="0.5" id="oxIn" value="0"></div>
    <div class="grp"><label>Y (mm):</label><input type="number" step="0.5" id="oyIn" value="0"></div>
    <button type="button" class="btn cancel" id="doClose" style="margin-left:auto">${isBn ? '✕ বাতিল' : '✕ Cancel'}</button>
    <button type="button" class="btn pri" id="doPr">${isBn ? '🖨 প্রিন্ট' : '🖨 Print'}</button>
  </div>
  <div class="stage"><div class="sheet leaf" id="sheet"><div id="leafWrap">${String(html)}</div></div></div>
  <script>
    const szSel = document.getElementById('szSel'), sheet = document.getElementById('sheet');
    const oxIn = document.getElementById('oxIn'), oyIn = document.getElementById('oyIn');
    const leafWrap = document.getElementById('leafWrap'), pgSt = document.getElementById('chkPageStyle');
    const FEED_KEY = 'csd_chk_pr_feed_v1';
    const saveFeed = () => { try { localStorage.setItem(FEED_KEY, JSON.stringify({ sz: szSel.value, ox: oxIn.value, oy: oyIn.value })); } catch {} };
    const applyLayout = () => {
      const v = szSel.value;
      const x = Number(oxIn.value) || 0, y = Number(oyIn.value) || 0;
      let baseX = 0;
      if (v === 'a4-tl' || v === 'a4-center') {
        sheet.className = 'sheet a4';
        pgSt.textContent = '@page{size:A4 portrait;margin:0mm!important}';
        if (v === 'a4-center') baseX = Math.max(0, (210 - ${w}) / 2);
      } else if (v === 'a4l-center') {
        sheet.className = 'sheet a4l';
        pgSt.textContent = '@page{size:A4 landscape;margin:0mm!important}';
        baseX = Math.max(0, (297 - ${w}) / 2);
      } else {
        sheet.className = 'sheet leaf';
        pgSt.textContent = '@page{size:${w}mm ${h}mm;margin:0mm!important}';
      }
      leafWrap.style.transform = 'translate(' + (baseX + x) + 'mm,' + y + 'mm)';
    };
    try {
      const saved = JSON.parse(localStorage.getItem(FEED_KEY) || 'null');
      if (saved && saved.sz) { szSel.value = saved.sz; oxIn.value = saved.ox || 0; oyIn.value = saved.oy || 0; }
    } catch {}
    applyLayout();
    szSel.onchange = () => { applyLayout(); saveFeed(); };
    oxIn.oninput = () => { applyLayout(); saveFeed(); };
    oyIn.oninput = () => { applyLayout(); saveFeed(); };
    document.getElementById('doPr').onclick = () => window.print();
    document.getElementById('doClose').onclick = () => { window.close(); setTimeout(() => { if (!window.closed && history.length > 1) history.back(); }, 150); };
    const doAutoPrint = () => {
      const imgs = Array.from(document.images || []);
      const waitImgs = Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r; })));
      const waitFonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.all([waitImgs, waitFonts]).then(() => setTimeout(() => window.print(), 120));
    };
    if (document.readyState === 'complete') doAutoPrint();
    else window.addEventListener('load', doAutoPrint);
  </script>
</body>
</html>`;
};
app.post('/api/print-view-form', express.urlencoded({ extended: true, limit: '5mb' }), (req, res) => {
  try {
    const { token, html, orient, size, margin, title, lang, mode, wMm, hMm } = req.body || {};
    const { id } = jwt.verify(String(token || ''), SECRET);
    const u = db.users.find(x => x.id === id);
    if (!u || !u.approved) return res.status(401).send('Unauthorized');
    if (!html) return res.status(400).send('Missing html');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    if (mode === 'cheque') {
      return res.send(renderChequePrintPage({ html: String(html), wMm, hMm, title, lang: lang || db.settings.lang || 'en' }));
    }
    const o = orient === 'portrait' ? 'portrait' : 'landscape', s = ['A4', 'Letter', 'Legal'].includes(size) ? size : 'A4', m = ['5mm', '8mm', '10mm', '15mm'].includes(margin) ? margin : '5mm';
    res.send(renderPrintPreviewPage({ html: String(html), orient: o, size: s, margin: m, title, token: String(token), lang: lang || db.settings.lang || 'en' }));
  } catch { res.status(401).send('Unauthorized'); }
});
app.post('/api/cheque-print-form', express.urlencoded({ extended: true, limit: '2mb' }), (req, res) => {
  try {
    const { token, html, wMm, hMm, title, lang } = req.body || {};
    const { id } = jwt.verify(String(token || ''), SECRET);
    const u = db.users.find(x => x.id === id);
    if (!u || !u.approved) return res.status(401).send('Unauthorized');
    if (!html) return res.status(400).send('Missing html');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(renderChequePrintPage({ html: String(html), wMm, hMm, title, lang: lang || db.settings.lang || 'en' }));
  } catch { res.status(401).send('Unauthorized'); }
});
app.get('/api/search', auth, (req, res) => {
  const q = String(req.query.q || '').trim().toLowerCase(); if (!q) return res.json([]);
  const out = [], has = (...a) => a.join(' ').toLowerCase().includes(q);
  db.customers.forEach(c => { const v = (c.vehicles || []).find(v => has(v.regP, v.regN, v.chP, v.chN, v.enN, v.brand)); if (has(c.name, c.mobile, c.email, c.reference, c.attnName) || v) out.push({ type: 'Customer', title: c.name, sub: [c.mobile, v && [v.brand, v.regP, v.regN].filter(Boolean).join(' ')].filter(Boolean).join(' · '), href: '#/customers?id=' + c.id }); });
  db.docs.forEach(d => { if (has(d.no, d.customer, d.reg, d.chassis, d.mobile)) out.push({ type: d.type === 'invoice' ? 'Invoice' : 'Job Card', title: d.no + ' — ' + (d.customer || ''), sub: d.reg || '', href: '#/docs?q=' + encodeURIComponent(d.no) }); });
  db.parts.forEach(p => { if (has(p.name)) out.push({ type: 'Part', title: p.name, sub: 'Qty ' + p.qty, href: '#/parts' }); });
  res.json(out.slice(0, 12));
});
app.get('/api/my', auth, (req, res) => res.json({ customer: db.customers.find(x => x.id === req.user.customerId) || null, docs: db.docs.filter(d => d.customerId === req.user.customerId) }));
app.get('/api/workshop-stats', auth, (req, res) => {
  const { from, to } = req.query, inR = d => !okRange(from, to) || (d.date >= from && d.date <= to);
  const inv = db.docs.filter(d => d.type === 'invoice' && inR(d));
  res.json({ customers: db.customers.length, vehicles: db.customers.reduce((s, c) => s + (c.vehicles || []).length, 0), jobcards: db.docs.filter(d => d.type === 'jobcard' && inR(d)).length, invoices: inv.length,
    sales: inv.reduce((s, d) => s + docTotal(d), 0), due: db.docs.filter(d => d.type === 'invoice').reduce((s, d) => s + Math.max(0, docTotal(d) - num(d.paid)), 0), parts: db.parts.length, out: db.parts.filter(p => num(p.qty) <= 0).length });
});
app.get('/api/sms/log', auth, (q, r) => r.json(db.smsLog.slice(0, 100)));
app.get('/api/sms/dues', auth, (q, r) => r.json(dueList()));
app.post('/api/sms/send', auth, async (req, res) => { const { to, text } = req.body || {}; if (!normMobile(to) || !text) return res.status(400).json({ error: 'মোবাইল নম্বর ও মেসেজ দিন' }); res.json(await sendSms(normMobile(to), text, { kind: 'manual' })); });
app.post('/api/sms/run', auth, admin, async (q, res) => res.json({ sent: await runReminders(true) }));

app.use('/api', (q, r) => r.status(404).json({ error: 'Not found' }));
app.get('*', (q, r) => r.sendFile(path.join(__dirname, 'public', 'index.html')));
const PORT = process.env.PORT || 3000;
initDb().then(() => {
  app.listen(PORT, () => console.log(`CSD-FS running → http://localhost:${PORT}`));
});
