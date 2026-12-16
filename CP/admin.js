import cfg from './firebase-config.js';
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js';
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, signOut, sendPasswordResetEmail } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js';
import { getFirestore, collection, doc, getDoc, getDocs, setDoc, query, orderBy, limit, onSnapshot, serverTimestamp, getCountFromServer, getAggregateFromServer, sum } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js';
import { getFunctions, httpsCallable } from 'https://www.gstatic.com/firebasejs/10.14.1/firebase-functions.js';

const REGION = 'europe-west1'; // نفس REGION في functions/index.js
const CURRENCIES = ['SDG', 'USD', 'SAR', 'AED', 'EGP'];
const RATE_CODES = ['SDG', 'SAR', 'AED', 'EGP'];

// ------------------------------------------------------------------ i18n
const T = {
  ar: {
    title: 'لوحة تحكم احفظ مالك', sub: 'للمدراء فقط', email: 'البريد الإلكتروني', pass: 'كلمة المرور', login: 'دخول', google: 'المتابعة باستخدام Google', forgot: 'نسيت كلمة المرور؟',
    resetSent: 'أرسلنا رابط إعادة التعيين إلى بريدك', enterEmail: 'اكتب بريدك أولاً', notAdmin: 'هذا الحساب ليس مديراً. أضف مستنداً باسم UID الخاص بك في المجموعة admins من Firebase Console.', logout: 'خروج',
    dash: 'الرئيسية', orders: 'الطلبات', users: 'المستخدمون', settings: 'الإعدادات', site: 'الموقع',
    pending: 'قيد المراجعة', approved: 'مكتمل', rejected: 'مرفوض', cancelled: 'ملغي', all: 'الكل',
    buy: 'شراء', sell: 'بيع', collect: 'سحب فعلي',
    st_pending: 'طلبات قيد المراجعة', st_users: 'المستخدمون', st_vault: 'ذهب الخزنة (جم)', st_wallet: 'ذهب المحافظ (جم)', st_total: 'إجمالي الذهب لدى العملاء (جم)', st_today: 'طلبات اليوم',
    latest: 'أحدث الطلبات', no_data: 'لا توجد بيانات', search: 'بحث…', type: 'النوع', status: 'الحالة',
    c_no: 'الرقم', c_user: 'العميل', c_type: 'النوع', c_grams: 'الجرامات', c_amount: 'المبلغ', c_status: 'الحالة', c_date: 'التاريخ', c_phone: 'الهاتف', c_email: 'البريد', c_vault: 'الخزنة', c_wallet: 'المحفظة', c_joined: 'انضم',
    o_details: 'تفاصيل الطلب', method: 'وسيلة الدفع', payout: 'بيانات استلام العميل', address: 'عنوان التسليم', storage: 'الحفظ', vault: 'الخزنة', wallet: 'المحفظة', price: 'سعر الجرام (USD)', spot: 'سعر الأونصة وقت الطلب',
    receipt: 'إيصال التحويل', note: 'ملاحظة للعميل (إلزامية عند الرفض)', approve: 'قبول', reject: 'رفض', close: 'إغلاق', adminNote: 'ملاحظة الإدارة',
    confirmApprove: 'تأكيد قبول الطلب؟', confirmReject: 'تأكيد رفض الطلب؟', done: 'تم', needReason: 'اكتب سبب الرفض',
    s_trading: 'تفعيل الشراء والبيع', s_buyM: 'هامش الشراء %', s_sellM: 'هامش البيع %', s_minBuy: 'أدنى شراء (USD)', s_minSell: 'أدنى بيع (جم)', s_minCollect: 'أدنى سحب فعلي (جم)',
    s_rates: 'أسعار الصرف (مقابل 1 دولار)', s_methods: 'وسائل الدفع', s_add: 'إضافة', s_edit: 'تعديل', s_del: 'حذف', s_save: 'حفظ', saved: 'تم الحفظ',
    m_title: 'الاسم', m_name: 'اسم صاحب الحساب', m_num: 'رقم الحساب', m_cur: 'العملة', m_any: 'أي عملة', m_note: 'ملاحظة', m_on: 'مفعّلة', m_off: 'معطّلة',
    s_noticeAr: 'إعلان التطبيق (عربي)', s_noticeEn: 'إعلان التطبيق (English)', s_wa: 'واتساب الدعم', s_mail: 'بريد الدعم', s_privacy: 'رابط سياسة الخصوصية',
    site_ann: 'شريط الإعلان في الموقع', site_annAr: 'الإعلان (عربي)', site_annEn: 'الإعلان (English)', site_hint: 'يظهر أعلى الصفحة الرئيسية للموقع. اتركه فارغاً لإخفائه.',
    err: 'حدث خطأ', cancel: 'إلغاء', total: 'الإجمالي', configMissing: 'إعدادات Firebase غير مضبوطة. أضف سرّ FIREBASE_CONFIG في GitHub.', lang: 'English'
  },
  en: {
    title: 'Save Your Money — Control panel', sub: 'Admins only', email: 'Email', pass: 'Password', login: 'Sign in', google: 'Continue with Google', forgot: 'Forgot password?',
    resetSent: 'A reset link was sent to your email', enterEmail: 'Enter your email first', notAdmin: 'This account is not an admin. Add a document named with your UID in the admins collection from the Firebase Console.', logout: 'Sign out',
    dash: 'Dashboard', orders: 'Orders', users: 'Users', settings: 'Settings', site: 'Website',
    pending: 'Pending', approved: 'Completed', rejected: 'Rejected', cancelled: 'Cancelled', all: 'All',
    buy: 'Buy', sell: 'Sell', collect: 'Physical withdrawal',
    st_pending: 'Orders under review', st_users: 'Users', st_vault: 'Vault gold (g)', st_wallet: 'Wallet gold (g)', st_total: 'Total customer gold (g)', st_today: 'Orders today',
    latest: 'Latest orders', no_data: 'No data', search: 'Search…', type: 'Type', status: 'Status',
    c_no: 'No.', c_user: 'Customer', c_type: 'Type', c_grams: 'Grams', c_amount: 'Amount', c_status: 'Status', c_date: 'Date', c_phone: 'Phone', c_email: 'Email', c_vault: 'Vault', c_wallet: 'Wallet', c_joined: 'Joined',
    o_details: 'Order details', method: 'Payment method', payout: 'Customer payout details', address: 'Delivery address', storage: 'Storage', vault: 'Vault', wallet: 'Wallet', price: 'Price / gram (USD)', spot: 'Ounce price at order time',
    receipt: 'Transfer receipt', note: 'Note to customer (required when rejecting)', approve: 'Approve', reject: 'Reject', close: 'Close', adminNote: 'Admin note',
    confirmApprove: 'Approve this order?', confirmReject: 'Reject this order?', done: 'Done', needReason: 'Write the rejection reason',
    s_trading: 'Enable buying and selling', s_buyM: 'Buy margin %', s_sellM: 'Sell margin %', s_minBuy: 'Min. buy (USD)', s_minSell: 'Min. sell (g)', s_minCollect: 'Min. physical withdrawal (g)',
    s_rates: 'Exchange rates (per 1 USD)', s_methods: 'Payment methods', s_add: 'Add', s_edit: 'Edit', s_del: 'Delete', s_save: 'Save', saved: 'Saved',
    m_title: 'Name', m_name: 'Account holder', m_num: 'Account number', m_cur: 'Currency', m_any: 'Any currency', m_note: 'Note', m_on: 'Enabled', m_off: 'Disabled',
    s_noticeAr: 'App announcement (Arabic)', s_noticeEn: 'App announcement (English)', s_wa: 'Support WhatsApp', s_mail: 'Support email', s_privacy: 'Privacy policy link',
    site_ann: 'Website announcement bar', site_annAr: 'Announcement (Arabic)', site_annEn: 'Announcement (English)', site_hint: 'Shown at the top of the website home page. Leave empty to hide.',
    err: 'Something went wrong', cancel: 'Cancel', total: 'Total', configMissing: 'Firebase is not configured. Add the FIREBASE_CONFIG secret in GitHub.', lang: 'العربية'
  }
};
let lang = localStorage.getItem('sym_cp_lang') || 'ar';
const t = (k) => T[lang][k] ?? k;
const $ = (s, r = document) => r.querySelector(s);
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = (n, d = 2) => Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
const fdate = (ts) => (ts && ts.toDate ? ts.toDate().toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB') : '');
const money = (n, c) => (c ? fmt(n, c === 'SDG' ? 0 : 2) + ' ' + c : '');

function toast(msg, bad) {
  const el = document.createElement('div');
  el.className = 'toast' + (bad ? ' bad' : '');
  el.textContent = msg;
  $('#toasts').appendChild(el);
  setTimeout(() => el.remove(), 3500);
}

// ------------------------------------------------------------------ firebase
const ready = cfg && cfg.apiKey && !String(cfg.apiKey).startsWith('REPLACE') && !String(cfg.apiKey).includes('${');
let auth, db, fns;
if (ready) {
  const app = initializeApp(cfg);
  auth = getAuth(app);
  db = getFirestore(app);
  fns = getFunctions(app, REGION);
}

const S = { user: null, admin: false, tab: 'dash', orders: [], users: [], wallets: {}, stats: null, config: null, unsub: null, filter: { status: 'pending', type: '', q: '' }, uq: '' };

function setLang(l) { lang = l; localStorage.setItem('sym_cp_lang', l); document.documentElement.lang = l; document.documentElement.dir = l === 'ar' ? 'rtl' : 'ltr'; document.title = t('title'); render(); }

// ------------------------------------------------------------------ auth screens
function renderAuth(msg) {
  $('#app').innerHTML = `<div class="authscreen"><div class="authcard">
    <img src="../assets/logo.png" alt=""><h1>${t('title')}</h1><p>${t('sub')}</p>
    <label class="field"><span>${t('email')}</span><input id="em" type="email" dir="ltr" autocomplete="username"></label>
    <label class="field"><span>${t('pass')}</span><input id="pw" type="password" dir="ltr" autocomplete="current-password"></label>
    <button class="btn gold full" id="go">${t('login')}</button>
    <button class="btn line full" id="gg">${t('google')}</button>
    <button class="link" id="fg">${t('forgot')}</button> <button class="link" id="lg">${t('lang')}</button>
    <div class="err" id="er">${esc(msg || '')}</div></div></div>`;
  const err = (e) => { $('#er').textContent = e; };
  $('#go').onclick = async () => { try { await signInWithEmailAndPassword(auth, $('#em').value.trim(), $('#pw').value); } catch (e) { err(t('err') + ': ' + (e.code || e.message)); } };
  $('#pw').onkeydown = (e) => { if (e.key === 'Enter') $('#go').click(); };
  $('#gg').onclick = async () => { try { await signInWithPopup(auth, new GoogleAuthProvider()); } catch (e) { err(t('err') + ': ' + (e.code || e.message)); } };
  $('#fg').onclick = async () => { const m = $('#em').value.trim(); if (!m) return err(t('enterEmail')); try { await sendPasswordResetEmail(auth, m); err(t('resetSent')); } catch (e) { err(e.code || e.message); } };
  $('#lg').onclick = () => setLang(lang === 'ar' ? 'en' : 'ar');
}

function renderNotAdmin() {
  $('#app').innerHTML = `<div class="authscreen"><div class="authcard"><img src="../assets/logo.png" alt=""><h1>${t('title')}</h1>
    <p>${esc(S.user.email || '')}</p><div class="err">${t('notAdmin')}</div><p dir="ltr" style="font-size:.8rem;user-select:all">UID: ${esc(S.user.uid)}</p>
    <button class="btn full" id="so">${t('logout')}</button></div></div>`;
  $('#so').onclick = () => signOut(auth);
}

// ------------------------------------------------------------------ data
function startData() {
  stopData();
  const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(300));
  S.unsub = onSnapshot(q, (snap) => {
    S.orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }));
    if (S.tab === 'dash' || S.tab === 'orders') renderBody();
    updateBadge();
  }, (e) => toast(e.code || e.message, true));
  loadConfig();
  loadStats();
}
function stopData() { if (S.unsub) S.unsub(); S.unsub = null; }
async function loadConfig() { try { const s = await getDoc(doc(db, 'config', 'app')); S.config = s.exists() ? s.data() : {}; } catch { S.config = {}; } }
async function loadStats() {
  try {
    const uc = await getCountFromServer(collection(db, 'users'));
    const ag = await getAggregateFromServer(collection(db, 'wallets'), { v: sum('vaultGrams'), w: sum('walletGrams') });
    S.stats = { users: uc.data().count, vault: ag.data().v || 0, wallet: ag.data().w || 0 };
  } catch (e) { S.stats = { users: 0, vault: 0, wallet: 0 }; }
  if (S.tab === 'dash') renderBody();
}
async function loadUsers() {
  try {
    const [us, ws] = await Promise.all([
      getDocs(query(collection(db, 'users'), orderBy('createdAt', 'desc'), limit(300))),
      getDocs(query(collection(db, 'wallets'), limit(1000)))
    ]);
    S.users = us.docs.map((d) => ({ id: d.id, ...d.data() }));
    S.wallets = {}; ws.docs.forEach((d) => { S.wallets[d.id] = d.data(); });
  } catch (e) { toast(e.code || e.message, true); }
  if (S.tab === 'users') renderBody();
}

// ------------------------------------------------------------------ layout
const TABS = [['dash', '📊'], ['orders', '🧾'], ['users', '👥'], ['settings', '⚙️'], ['site', '🌐']];
function pendingCount() { return S.orders.filter((o) => o.status === 'pending').length; }
function updateBadge() { const b = $('#bdg'); if (b) { const n = pendingCount(); b.textContent = n; b.style.display = n ? '' : 'none'; } }

function render() {
  if (!ready) { $('#app').innerHTML = `<div class="authscreen"><div class="authcard"><img src="../assets/logo.png" alt=""><h1>${t('title')}</h1><div class="err">${t('configMissing')}</div></div></div>`; return; }
  if (!S.user) return renderAuth();
  if (!S.admin) return renderNotAdmin();
  $('#app').innerHTML = `<div class="layout">
    <aside class="sidebar" id="sb"><div class="sidebrand"><img src="../assets/logo.png" alt=""><span>${lang === 'ar' ? 'احفظ مالك' : 'Save Your Money'}</span></div>
      <div class="nav">${TABS.map(([k, i]) => `<button data-tab="${k}" class="${S.tab === k ? 'active' : ''}">${i} ${t(k)}${k === 'orders' ? '<span class="badge" id="bdg" style="display:none">0</span>' : ''}</button>`).join('')}</div>
      <div class="side-foot"><a href="https://2mzya.github.io/" target="_blank" rel="noopener" dir="ltr" style="color:#eadfbe;font-size:.75rem;letter-spacing:.08em;text-align:center;text-decoration:none">BY MOHAMAD ZAHIR</a><button class="btn line sm" id="lg" style="color:#eadfbe">${t('lang')}</button><button class="btn sm" id="so">${t('logout')}</button></div></aside>
    <div class="main"><div class="topbar"><button class="hamb" id="hb">☰</button><h2 id="ttl"></h2><span class="who">${esc(S.user.email || '')}</span></div><div class="content" id="body"></div></div></div>`;
  document.querySelectorAll('[data-tab]').forEach((b) => (b.onclick = () => { S.tab = b.dataset.tab; $('#sb').classList.remove('open'); if (S.tab === 'users' && !S.users.length) loadUsers(); render(); }));
  $('#lg').onclick = () => setLang(lang === 'ar' ? 'en' : 'ar');
  $('#so').onclick = () => signOut(auth);
  $('#hb').onclick = () => $('#sb').classList.toggle('open');
  renderBody(); updateBadge();
}

function renderBody() {
  const body = $('#body'); if (!body) return;
  $('#ttl').textContent = t(S.tab);
  ({ dash: viewDash, orders: viewOrders, users: viewUsers, settings: viewSettings, site: viewSite })[S.tab](body);
}

// ------------------------------------------------------------------ views
function ordersTable(list) {
  if (!list.length) return `<div class="empty">${t('no_data')}</div>`;
  return `<div class="tablewrap"><table><thead><tr><th>${t('c_no')}</th><th>${t('c_user')}</th><th>${t('c_type')}</th><th>${t('c_grams')}</th><th>${t('c_amount')}</th><th>${t('c_status')}</th><th>${t('c_date')}</th></tr></thead><tbody>
  ${list.map((o) => `<tr class="click" data-oid="${esc(o.id)}"><td dir="ltr">#${esc(o.orderNo)}</td><td>${esc(o.userName)}</td><td>${t(o.type)}</td><td dir="ltr">${fmt(o.grams, 3)}</td><td dir="ltr">${o.type === 'collect' ? '—' : esc(money(o.amountLocal, o.currency))}</td><td><span class="pill ${esc(o.status)}">${t(o.status)}</span></td><td>${esc(fdate(o.createdAt))}</td></tr>`).join('')}</tbody></table></div>`;
}
function bindOrderRows(root) { root.querySelectorAll('[data-oid]').forEach((r) => (r.onclick = () => openOrder(S.orders.find((o) => o.id === r.dataset.oid)))); }

function viewDash(el) {
  const st = S.stats || { users: 0, vault: 0, wallet: 0 };
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const todayN = S.orders.filter((o) => o.createdAt && o.createdAt.toDate && o.createdAt.toDate() >= today).length;
  el.innerHTML = `<div class="stats">
    <div class="stat gold"><small>${t('st_pending')}</small><b>${pendingCount()}</b></div>
    <div class="stat"><small>${t('st_today')}</small><b>${todayN}</b></div>
    <div class="stat"><small>${t('st_users')}</small><b>${st.users}</b></div>
    <div class="stat"><small>${t('st_vault')}</small><b dir="ltr">${fmt(st.vault, 3)}</b></div>
    <div class="stat"><small>${t('st_wallet')}</small><b dir="ltr">${fmt(st.wallet, 3)}</b></div>
    <div class="stat gold"><small>${t('st_total')}</small><b dir="ltr">${fmt(st.vault + st.wallet, 3)}</b></div></div>
    <div class="panel"><h3>${t('latest')}</h3>${ordersTable(S.orders.slice(0, 8))}</div>`;
  bindOrderRows(el);
}

function viewOrders(el) {
  const f = S.filter;
  el.innerHTML = `<div class="toolbar">
    <select id="fs"><option value="">${t('all')}</option>${['pending', 'approved', 'rejected', 'cancelled'].map((s) => `<option value="${s}" ${f.status === s ? 'selected' : ''}>${t(s)}</option>`).join('')}</select>
    <select id="ft"><option value="">${t('type')}: ${t('all')}</option>${['buy', 'sell', 'collect'].map((s) => `<option value="${s}" ${f.type === s ? 'selected' : ''}>${t(s)}</option>`).join('')}</select>
    <input id="fq" type="search" placeholder="${t('search')}" value="${esc(f.q)}"></div><div class="panel" id="otab"></div>`;
  const draw = () => {
    const q = f.q.trim().toLowerCase();
    const list = S.orders.filter((o) => (!f.status || o.status === f.status) && (!f.type || o.type === f.type) && (!q || `${o.orderNo} ${o.userName} ${o.userPhone}`.toLowerCase().includes(q)));
    $('#otab').innerHTML = ordersTable(list); bindOrderRows($('#otab'));
  };
  $('#fs').onchange = (e) => { f.status = e.target.value; draw(); };
  $('#ft').onchange = (e) => { f.type = e.target.value; draw(); };
  $('#fq').oninput = (e) => { f.q = e.target.value; draw(); };
  draw();
}

function viewUsers(el) {
  const q = S.uq.trim().toLowerCase();
  const list = S.users.filter((u) => !q || `${u.name} ${u.email} ${u.phone}`.toLowerCase().includes(q));
  el.innerHTML = `<div class="toolbar"><input id="uq" type="search" placeholder="${t('search')}" value="${esc(S.uq)}"></div><div class="panel">${!list.length ? `<div class="empty">${t('no_data')}</div>` : `<div class="tablewrap"><table><thead><tr><th>${t('c_user')}</th><th>${t('c_email')}</th><th>${t('c_phone')}</th><th>${t('c_vault')}</th><th>${t('c_wallet')}</th><th>${t('c_joined')}</th></tr></thead><tbody>
    ${list.map((u) => { const w = S.wallets[u.id] || {}; const wa = String(u.phone || '').replace(/[^0-9]/g, '');
      return `<tr><td>${esc(u.name)}</td><td dir="ltr">${esc(u.email)}</td><td dir="ltr">${wa ? `<a href="https://wa.me/${wa}" target="_blank" rel="noopener">${esc(u.phone)}</a>` : ''}</td><td dir="ltr">${fmt(w.vaultGrams, 3)}</td><td dir="ltr">${fmt(w.walletGrams, 3)}</td><td>${esc(fdate(u.createdAt))}</td></tr>`; }).join('')}</tbody></table></div>`}</div>`;
  $('#uq').oninput = (e) => { S.uq = e.target.value; const pos = e.target.selectionStart; viewUsers(el); const n = $('#uq'); n.focus(); n.setSelectionRange(pos, pos); };
}

// ------------------------------------------------------------------ order modal
async function openOrder(o) {
  if (!o) return;
  const bg = document.createElement('div'); bg.className = 'modalbg';
  const kv = (k, v) => (v === undefined || v === '' || v === null ? '' : `<div class="kv"><span>${k}</span><span>${v}</span></div>`);
  const wa = String(o.userPhone || '').replace(/[^0-9]/g, '');
  bg.innerHTML = `<div class="modal"><h3>${t('o_details')} <span dir="ltr">#${esc(o.orderNo)}</span> <span class="pill ${esc(o.status)}">${t(o.status)}</span></h3>
    ${kv(t('c_user'), esc(o.userName))}${kv(t('c_phone'), wa ? `<a dir="ltr" href="https://wa.me/${wa}" target="_blank" rel="noopener">${esc(o.userPhone)}</a>` : '')}
    ${kv(t('c_type'), t(o.type))}${kv(t('c_grams'), `<span dir="ltr">${fmt(o.grams, 3)}</span>`)}
    ${o.type !== 'collect' ? kv(t('c_amount'), `<span dir="ltr">${esc(money(o.amountLocal, o.currency))}</span>`) + kv(t('price'), `<span dir="ltr">$${fmt(o.pricePerGramUsd)}</span>`) + kv(t('spot'), `<span dir="ltr">$${fmt(o.spotOunceUsd)}</span>`) : ''}
    ${kv(t('storage'), t(o.storage))}${kv(t('method'), esc(o.methodTitle))}${kv(t('payout'), esc(o.payout))}${kv(t('address'), esc(o.address))}
    ${kv(t('c_date'), esc(fdate(o.createdAt)))}${kv(t('adminNote'), esc(o.adminNote))}
    <div id="rc"></div>
    ${o.status === 'pending' ? `<label class="field"><span>${t('note')}</span><textarea id="nt" rows="2"></textarea></label><div class="row"><button class="btn gold" id="ap">${t('approve')}</button><button class="btn red" id="rj">${t('reject')}</button></div>` : ''}
    <div class="row"><button class="btn line" id="cl">${t('close')}</button></div></div>`;
  document.body.appendChild(bg);
  const close = () => bg.remove();
  bg.onclick = (e) => { if (e.target === bg) close(); };
  $('#cl', bg).onclick = close;
  if (o.type === 'buy') {
    try {
      const r = await getDoc(doc(db, 'order_receipts', o.id));
      const data = r.exists() ? r.data().data : null;
      if (data) $('#rc', bg).innerHTML = `<h3 style="margin-top:12px">${t('receipt')}</h3><a href="data:image/jpeg;base64,${data}" target="_blank" rel="noopener"><img class="receipt" alt="receipt" src="data:image/jpeg;base64,${data}"></a>`;
    } catch (e) { /* no receipt */ }
  }
  const review = async (approve) => {
    const note = ($('#nt', bg) || {}).value || '';
    if (!approve && !note.trim()) return toast(t('needReason'), true);
    if (!confirm(approve ? t('confirmApprove') : t('confirmReject'))) return;
    const btns = bg.querySelectorAll('button'); btns.forEach((b) => (b.disabled = true));
    try {
      await httpsCallable(fns, 'reviewOrder')({ orderId: o.id, approve, note: note.trim(), lang });
      toast(t('done')); close();
    } catch (e) { toast(e.message || t('err'), true); btns.forEach((b) => (b.disabled = false)); }
  };
  if ($('#ap', bg)) { $('#ap', bg).onclick = () => review(true); $('#rj', bg).onclick = () => review(false); }
}

// ------------------------------------------------------------------ settings
function viewSettings(el) {
  if (S.config === null) { el.innerHTML = '<div class="empty">…</div>'; loadConfig().then(() => { if (S.tab === 'settings') renderBody(); }); return; }
  const c = S.config || {};
  const rates = { SDG: 3000, SAR: 3.75, AED: 3.6725, EGP: 50, ...(c.rates || {}) };
  const val = (k, d) => (c[k] === undefined ? d : c[k]);
  S.methods = S.methods || (c.methods || []).map((m) => ({ ...m }));
  const inp = (id, label, v, extra = '') => `<label class="field"><span>${label}</span><input id="${id}" value="${esc(v)}" ${extra}></label>`;
  el.innerHTML = `<div class="panel"><label style="display:flex;gap:10px;align-items:center;font-weight:800"><input type="checkbox" id="tr" style="width:auto" ${c.tradingEnabled === false ? '' : 'checked'}> ${t('s_trading')}</label>
    <div class="grid3">${inp('bm', t('s_buyM'), val('buyMarginPct', 1.5), 'type="number" step="0.1" dir="ltr"')}${inp('sm', t('s_sellM'), val('sellMarginPct', 1.5), 'type="number" step="0.1" dir="ltr"')}${inp('mb', t('s_minBuy'), val('minBuyUsd', 5), 'type="number" dir="ltr"')}</div>
    <div class="grid2">${inp('ms', t('s_minSell'), val('minSellGrams', 0.1), 'type="number" step="0.01" dir="ltr"')}${inp('mc', t('s_minCollect'), val('minCollectGrams', 5), 'type="number" dir="ltr"')}</div></div>
    <div class="panel"><h3>${t('s_rates')}</h3><div class="grid2">${RATE_CODES.map((k) => inp('r_' + k, k, rates[k], 'type="number" step="any" dir="ltr"')).join('')}</div></div>
    <div class="panel"><h3>${t('s_methods')} <button class="btn sm gold" id="addm" style="margin-inline-start:10px">+ ${t('s_add')}</button></h3><div id="mlist"></div></div>
    <div class="panel"><div class="grid2"><label class="field"><span>${t('s_noticeAr')}</span><textarea id="na" rows="2">${esc(c.notice || '')}</textarea></label><label class="field"><span>${t('s_noticeEn')}</span><textarea id="ne" rows="2" dir="ltr">${esc(c.noticeEn || '')}</textarea></label></div>
    <div class="grid3">${inp('wa', t('s_wa'), c.supportWhatsapp || '', 'dir="ltr"')}${inp('mail', t('s_mail'), c.supportEmail || '', 'dir="ltr"')}${inp('pv', t('s_privacy'), c.privacyUrl || '', 'dir="ltr"')}</div></div>
    <button class="btn gold" id="sv">${t('s_save')}</button>`;
  const drawM = () => {
    $('#mlist').innerHTML = !S.methods.length ? `<div class="empty">${t('no_data')}</div>` : `<div class="tablewrap"><table><tbody>${S.methods.map((m, i) => `<tr><td>${esc(m.title)}</td><td dir="ltr">${esc(m.accountNumber)}</td><td>${esc(m.currency || t('m_any'))}</td><td>${m.enabled === false ? t('m_off') : t('m_on')}</td><td><button class="btn sm line" data-e="${i}">${t('s_edit')}</button> <button class="btn sm red" data-d="${i}">${t('s_del')}</button></td></tr>`).join('')}</tbody></table></div>`;
    $('#mlist').querySelectorAll('[data-e]').forEach((b) => (b.onclick = () => editMethod(+b.dataset.e)));
    $('#mlist').querySelectorAll('[data-d]').forEach((b) => (b.onclick = () => { S.methods.splice(+b.dataset.d, 1); drawM(); }));
  };
  const editMethod = (i) => {
    const m = i === undefined ? { id: String(Date.now()), enabled: true, currency: '' } : { ...S.methods[i] };
    const bg = document.createElement('div'); bg.className = 'modalbg';
    bg.innerHTML = `<div class="modal"><h3>${t('s_methods')}</h3>
      <label class="field"><span>${t('m_title')}</span><input id="m1" value="${esc(m.title || '')}"></label>
      <label class="field"><span>${t('m_name')}</span><input id="m2" value="${esc(m.accountName || '')}"></label>
      <label class="field"><span>${t('m_num')}</span><input id="m3" dir="ltr" value="${esc(m.accountNumber || '')}"></label>
      <label class="field"><span>${t('m_cur')}</span><select id="m4"><option value="">${t('m_any')}</option>${CURRENCIES.map((x) => `<option ${m.currency === x ? 'selected' : ''}>${x}</option>`).join('')}</select></label>
      <label class="field"><span>${t('m_note')}</span><input id="m5" value="${esc(m.note || '')}"></label>
      <label style="display:flex;gap:8px;align-items:center;font-weight:700"><input type="checkbox" id="m6" style="width:auto" ${m.enabled === false ? '' : 'checked'}> ${t('m_on')}</label>
      <div class="row"><button class="btn gold" id="ok">${t('s_save')}</button><button class="btn line" id="no">${t('cancel')}</button></div></div>`;
    document.body.appendChild(bg);
    $('#no', bg).onclick = () => bg.remove();
    $('#ok', bg).onclick = () => {
      const n = { id: m.id, title: $('#m1', bg).value.trim(), accountName: $('#m2', bg).value.trim(), accountNumber: $('#m3', bg).value.trim(), currency: $('#m4', bg).value, note: $('#m5', bg).value.trim(), enabled: $('#m6', bg).checked };
      if (!n.title || !n.accountName || !n.accountNumber) return toast(t('err'), true);
      if (i === undefined) S.methods.push(n); else S.methods[i] = n;
      bg.remove(); drawM();
    };
  };
  $('#addm').onclick = () => editMethod();
  drawM();
  $('#sv').onclick = async () => {
    const num = (id) => parseFloat($('#' + id).value);
    const rs = {}; for (const k of RATE_CODES) { const v = num('r_' + k); if (!(v > 0)) return toast(`${k}: ${t('err')}`, true); rs[k] = v; }
    const bm = num('bm'), sm = num('sm');
    if (!(bm >= 0 && bm <= 20 && sm >= 0 && sm <= 20)) return toast(t('err') + ' (0–20%)', true);
    const data = { tradingEnabled: $('#tr').checked, buyMarginPct: bm, sellMarginPct: sm, minBuyUsd: num('mb') || 0, minSellGrams: num('ms') || 0, minCollectGrams: num('mc') || 0,
      rates: { USD: 1, ...rs }, methods: S.methods, notice: $('#na').value.trim(), noticeEn: $('#ne').value.trim(), supportWhatsapp: $('#wa').value.trim(), supportEmail: $('#mail').value.trim(), privacyUrl: $('#pv').value.trim(), updatedAt: serverTimestamp() };
    try { await setDoc(doc(db, 'config', 'app'), data, { merge: true }); S.config = { ...S.config, ...data }; toast(t('saved')); } catch (e) { toast(e.code || e.message, true); }
  };
}

// ------------------------------------------------------------------ website announcement
async function viewSite(el) {
  let d = {};
  try { const s = await getDoc(doc(db, 'public', 'site')); d = s.exists() ? s.data() : {}; } catch { /* empty */ }
  el.innerHTML = `<div class="panel"><h3>${t('site_ann')}</h3><p style="color:var(--muted)">${t('site_hint')}</p>
    <label class="field"><span>${t('site_annAr')}</span><input id="aa" value="${esc(d.announcementAr || '')}"></label>
    <label class="field"><span>${t('site_annEn')}</span><input id="ae" dir="ltr" value="${esc(d.announcementEn || '')}"></label>
    <button class="btn gold" id="sa">${t('s_save')}</button></div>`;
  $('#sa').onclick = async () => {
    try { await setDoc(doc(db, 'public', 'site'), { announcementAr: $('#aa').value.trim(), announcementEn: $('#ae').value.trim(), updatedAt: serverTimestamp() }, { merge: true }); toast(t('saved')); } catch (e) { toast(e.code || e.message, true); }
  };
}

// ------------------------------------------------------------------ boot
document.documentElement.lang = lang; document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr'; document.title = t('title');
if (!ready) render();
else onAuthStateChanged(auth, async (u) => {
  stopData(); S.user = u; S.admin = false; S.methods = null;
  if (!u) return render();
  try { const a = await getDoc(doc(db, 'admins', u.uid)); S.admin = a.exists() && a.data().enabled !== false; } catch { S.admin = false; }
  if (S.admin) startData();
  render();
});
