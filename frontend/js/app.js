const SERVICES = {
  auth: 'http://localhost:4001',
  home: 'http://localhost:4002',
  cart: 'http://localhost:4003',
  payment: 'http://localhost:4004',
  tracking: 'http://localhost:4005'
};

const statusEl = document.getElementById('status');
const userChip = document.getElementById('user-chip');
const authScreen = document.getElementById('auth-screen');
const appScreen = document.getElementById('app-screen');
const productListEl = document.getElementById('product-list');
const cartItemsEl = document.getElementById('cart-items');
const paymentsEl = document.getElementById('payments');
const trackingEl = document.getElementById('tracking');
const checkoutBtn = document.getElementById('checkout');
const clearCartBtn = document.getElementById('clear-cart');
const logoutBtn = document.getElementById('logout');
const loginForm = document.getElementById('login-form');
const demoBtn = document.getElementById('demo-login');

let token = null;
let currentUser = null;
let products = [];
let productsById = {};
let cart = [];

function setStatus(text){ statusEl.textContent = text || '' }
function showAuth(){ authScreen.classList.remove('hidden'); appScreen.classList.add('hidden'); userChip.classList.add('hidden'); }
function showApp(){ authScreen.classList.add('hidden'); appScreen.classList.remove('hidden'); }
function setUser(user){ currentUser = user; if(user){ userChip.textContent = `${user.name || user.email}`; userChip.classList.remove('hidden'); } else { userChip.classList.add('hidden'); } }
function authHeader(){ return { 'Authorization': `Bearer ${token}` }; }

function saveSession(){ if(token){ localStorage.setItem('demo_token', token); localStorage.setItem('demo_user', JSON.stringify(currentUser||{})); } }
function loadSession(){ const t = localStorage.getItem('demo_token'); if(t){ token = t; try{ currentUser = JSON.parse(localStorage.getItem('demo_user')||'{}'); setUser(currentUser); showApp(); }catch(_e){} } }

async function login(email,password){
  setStatus('Signing in...');
  const res = await fetch(`${SERVICES.auth}/login`,{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({email,password}) });
  if(!res.ok) throw new Error('Login failed');
  const data = await res.json();
  token = data.token; setUser(data.user); saveSession();
}

async function demoLogin(){
  setStatus('Requesting demo token...');
  const res = await fetch(`${SERVICES.auth}/demo-token`,{ method:'POST', headers:{'Content-Type':'application/json'}, body: JSON.stringify({ email: 'alice@example.com' }) });
  if(!res.ok) throw new Error('Demo token failed');
  const data = await res.json();
  token = data.token; setUser(data.user || {email:'alice@example.com', name:'Alice Doe'}); saveSession();
}

async function fetchProducts(){
  setStatus('Loading products...');
  const res = await fetch(`${SERVICES.home}/products`);
  if(!res.ok) throw new Error('Products fetch failed');
  products = await res.json();
  productsById = Object.fromEntries((products||[]).map(p=>[p.id,p]));
  renderProducts(products||[]);
  setStatus('');
}

function renderProducts(list){
  productListEl.innerHTML = '';
  if(!list.length){ productListEl.innerHTML = '<p class="muted">No products found.</p>'; return; }
  list.forEach(p=>{
    const el = document.createElement('div');
    el.className = 'card';
    el.innerHTML = `<h3>${escapeHtml(p.title || 'Product')}</h3>
      <div class="muted">${escapeHtml(p.description || '')}</div>
      <div class="price">$${(p.price||0).toFixed(2)}</div>
      <button>Add to cart</button>`;
    el.querySelector('button').addEventListener('click',()=>addToCart(p.id));
    productListEl.appendChild(el);
  });
}

async function fetchCart(){
  if(!token) return;
  setStatus('Loading cart...');
  const res = await fetch(`${SERVICES.cart}/cart`,{ headers:{...authHeader()} });
  if(!res.ok) throw new Error('Cart fetch failed');
  cart = await res.json() || [];
  renderCart();
  setStatus('');
}

async function addToCart(productId){
  if(!token){ alert('Please login first'); return; }
  await fetch(`${SERVICES.cart}/cart/add`,{ method:'POST', headers:{'Content-Type':'application/json', ...authHeader()}, body: JSON.stringify({ productId, qty:1 }) });
  await fetchCart();
}

async function removeFromCart(itemId){
  await fetch(`${SERVICES.cart}/cart/remove`,{ method:'POST', headers:{'Content-Type':'application/json', ...authHeader()}, body: JSON.stringify({ itemId }) });
  await fetchCart();
}

async function clearCart(){
  await fetch(`${SERVICES.cart}/cart/clear`,{ method:'POST', headers:{...authHeader()} });
  cart = []; renderCart();
}

function renderCart(){
  cartItemsEl.innerHTML = '';
  if(!cart.length){ cartItemsEl.innerHTML = '<li class="muted">Cart is empty</li>'; return; }
  let total = 0;
  cart.forEach(item=>{
    const prod = productsById[item.productId] || {};
    const line = (prod.price||0) * (item.qty||1);
    total += line;
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${escapeHtml(prod.title || item.productId)}</strong> x${item.qty||1}</div>
      <div class="muted">$${line.toFixed(2)}</div>
      <div class="actions"><button class="secondary" data-id="${item.id}">Remove</button></div>`;
    li.querySelector('button').addEventListener('click',()=>removeFromCart(item.id));
    cartItemsEl.appendChild(li);
  });
  const totalLi = document.createElement('li');
  totalLi.innerHTML = `<strong>Total: $${total.toFixed(2)}</strong>`;
  cartItemsEl.appendChild(totalLi);
}

async function checkout(){
  if(!cart.length){ alert('Cart empty'); return; }
  checkoutBtn.disabled = true; setStatus('Processing payment...');
  const amount = cart.reduce((sum,item)=>{
    const prod = productsById[item.productId] || {}; return sum + (prod.price||0) * (item.qty||1);
  },0);
  const res = await fetch(`${SERVICES.payment}/payments`,{
    method:'POST', headers:{'Content-Type':'application/json', ...authHeader()},
    body: JSON.stringify({ amount, cart })
  });
  if(!res.ok){ setStatus('Payment failed'); checkoutBtn.disabled=false; return; }
  const data = await res.json();
  alert('Payment stored with id ' + data.id);
  await fetchPayments();
  await fetchTracking();
  await clearCart();
  setStatus('Checkout complete'); checkoutBtn.disabled=false;
}

async function fetchPayments(){
  if(!token) return;
  setStatus('Loading payments...');
  const res = await fetch(`${SERVICES.payment}/payments`,{ headers:{...authHeader()} });
  if(!res.ok) throw new Error('Payments fetch failed');
  const list = await res.json() || [];
  renderPayments(list);
  setStatus('');
  return list;
}

function renderPayments(list){
  paymentsEl.innerHTML = '';
  if(!list.length){ paymentsEl.innerHTML = '<li class="muted">No payments yet.</li>'; return; }
  list.forEach(p=>{
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${p.id}</strong></div>
      <div class="muted">$${(p.amount||0).toFixed(2)} · ${new Date(p.createdAt).toLocaleString()}</div>
      <div class="pill">${p.status}</div>`;
    paymentsEl.appendChild(li);
  });
}

async function fetchTracking(){
  if(!token) return;
  const payments = await fetch(`${SERVICES.payment}/payments`,{ headers:{...authHeader()} });
  if(!payments.ok) return;
  const paymentList = await payments.json();
  const tracks = await Promise.all(paymentList.map(async p=>{
    try{ const res = await fetch(`${SERVICES.tracking}/track/order/${p.id}`,{ headers:{...authHeader()} }); if(!res.ok) throw new Error('no track'); return res.json(); }catch(_e){ return null; }
  }));
  renderTracking(tracks.filter(Boolean));
}

function renderTracking(list){
  trackingEl.innerHTML = '';
  if(!list.length){ trackingEl.innerHTML = '<li class="muted">No tracking yet.</li>'; return; }
  list.forEach(t=>{
    const li = document.createElement('li');
    li.innerHTML = `<div><strong>${t.orderId}</strong></div>
      <div class="pill">${t.status}</div>
      <div class="muted">Updated ${new Date(t.history.slice(-1)[0].at).toLocaleString()}</div>`;
    trackingEl.appendChild(li);
  });
}

function escapeHtml(s){ return String(s).replace(/[&<>"']/g, c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;','\'':'&#39;'}[c])) }

loginForm.addEventListener('submit', async (e)=>{
  e.preventDefault();
  const email = document.getElementById('email').value;
  const password = document.getElementById('password').value;
  try{ await login(email,password); showApp(); await fetchProducts(); await fetchCart(); await fetchPayments(); await fetchTracking(); setStatus(''); }
  catch(err){ console.error(err); setStatus('Login failed'); alert('Login failed'); }
});

demoBtn.addEventListener('click', async ()=>{
  try{ await demoLogin(); showApp(); await fetchProducts(); await fetchCart(); await fetchPayments(); await fetchTracking(); setStatus(''); }
  catch(err){ console.error(err); setStatus('Demo login failed'); alert('Demo login failed'); }
});

checkoutBtn.addEventListener('click', ()=>{ checkout().catch(err=>{ console.error(err); setStatus('Checkout failed'); checkoutBtn.disabled=false; }); });
clearCartBtn.addEventListener('click', ()=>{ clearCart().catch(err=>console.error(err)); });
logoutBtn.addEventListener('click', ()=>{ token=null; currentUser=null; cart=[]; products=[]; productsById={}; localStorage.clear(); setUser(null); showAuth(); setStatus('Logged out'); });

// bootstrap
loadSession();
if(token){ fetchProducts().then(()=>fetchCart()).then(()=>fetchPayments()).then(()=>fetchTracking()).catch(console.error); }
else { setStatus('Please login'); showAuth(); }