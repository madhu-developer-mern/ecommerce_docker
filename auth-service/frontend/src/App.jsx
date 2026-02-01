import React, { useEffect, useState } from 'react'

const API_BASE = import.meta.env.VITE_API_BASE || 'http://localhost:4001'
const PRODUCTS_API = import.meta.env.VITE_PRODUCTS_API || 'http://localhost:4002'
const CART_API = import.meta.env.VITE_CART_API || 'http://localhost:4003'
const PAYMENT_API = import.meta.env.VITE_PAYMENT_API || 'http://localhost:4004'

function Input({label, ...props}){
  return (
    <label className="block">
      <span className="text-sm font-medium text-gray-700">{label}</span>
      <input className="mt-1 block w-full rounded border px-3 py-2" {...props} />
    </label>
  )
}

export default function App(){
  const [tab,setTab] = useState('products')
  const [token,setToken] = useState(localStorage.getItem('auth_token')||'')
  const [user,setUser] = useState(null)
  const [loading,setLoading] = useState(false)
  const [message,setMessage] = useState('')
  const [cart,setCart] = useState([])
  const [showUserMenu,setShowUserMenu] = useState(false)
  const [showLoginModal,setShowLoginModal] = useState(false)
  const [loginMode,setLoginMode] = useState('login')

  useEffect(()=>{ if(token) fetchVerify(token) },[token])

  async function fetchVerify(t){
    setLoading(true)
    try{
      const res = await fetch(`${API_BASE}/verify`,{ headers: { Authorization: `Bearer ${t}` } })
      const data = await res.json();
      if(!res.ok) { setUser(null); }
      else setUser(data.user)
    }catch(e){ setUser(null) }
    setLoading(false)
  }

  function saveToken(t){ setToken(t); localStorage.setItem('auth_token', t) }
  function clearToken(){ setToken(''); localStorage.removeItem('auth_token'); setUser(null); setShowUserMenu(false); setTab('products') }

  async function submit(endpoint, body){
    setLoading(true); setMessage('')
    try{
      const res = await fetch(`${API_BASE}/${endpoint}`,{
        method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)
      })
      const data = await res.json()
      if(!res.ok) { setMessage(data.error || 'Request failed'); }
      else { if(data.token) saveToken(data.token); setUser(data.user||null); setMessage('Success'); setShowLoginModal(false) }
    }catch(e){ setMessage('Network error') }
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Header/Navbar */}
      <header className="bg-blue-600 text-white shadow">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
          <div className="text-2xl font-bold cursor-pointer" onClick={()=>setTab('products')}>
            🛍️ eComm
          </div>
          
          <input 
            type="text" 
            placeholder="Search products..." 
            className="flex-1 px-3 py-2 rounded text-black" 
          />

          <div className="flex items-center gap-4">
            {/* Cart Icon */}
            <div className="relative cursor-pointer" onClick={()=>setTab('cart')}>
              <div className="text-2xl">🛒</div>
              {cart.length > 0 && <span className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs">{cart.length}</span>}
            </div>

            {/* User Menu */}
            <div className="relative">
              <button 
                className="px-3 py-2 bg-white text-blue-600 rounded hover:bg-gray-100"
                onClick={()=>setShowUserMenu(!showUserMenu)}
              >
                {user? user.email : 'Account'}
              </button>
              
              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-white text-gray-900 rounded shadow-lg z-50">
                  {user? (
                    <>
                      <div className="px-4 py-2 border-b">
                        <div className="font-semibold">{user.email}</div>
                        <div className="text-xs text-gray-500">ID: {user.id?.slice(0,8)}</div>
                      </div>
                      <button className="w-full text-left px-4 py-2 hover:bg-gray-100" onClick={()=>{setTab('profile'); setShowUserMenu(false)}}>
                        My Profile
                      </button>
                      <button className="w-full text-left px-4 py-2 hover:bg-gray-100 text-red-600" onClick={clearToken}>
                        Logout
                      </button>
                    </>
                  ) : (
                    <>
                      <button className="w-full text-left px-4 py-2 hover:bg-gray-100" onClick={()=>{setShowLoginModal(true); setLoginMode('login'); setShowUserMenu(false)}}>
                        Login
                      </button>
                      <button className="w-full text-left px-4 py-2 hover:bg-gray-100" onClick={()=>{setShowLoginModal(true); setLoginMode('register'); setShowUserMenu(false)}}>
                        Register
                      </button>
                    </>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Login/Register Modal */}
      {showLoginModal && !user && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-40">
          <div className="bg-white rounded shadow-lg p-6 max-w-md w-full mx-4">
            <div className="flex gap-2 mb-4">
              <button 
                className={`px-3 py-1 rounded ${loginMode==='login'?'bg-blue-600 text-white':'bg-gray-100'}`} 
                onClick={()=>setLoginMode('login')}
              >
                Login
              </button>
              <button 
                className={`px-3 py-1 rounded ${loginMode==='register'?'bg-blue-600 text-white':'bg-gray-100'}`} 
                onClick={()=>setLoginMode('register')}
              >
                Register
              </button>
            </div>

            {message && <div className="mb-3 text-sm text-red-600">{message}</div>}

            {loginMode==='login'? (
              <LoginForm onSubmit={(b)=>submit('login', b)} loading={loading} />
            ) : (
              <RegisterForm onSubmit={(b)=>submit('register', b)} loading={loading} />
            )}

            <button 
              className="mt-4 w-full text-center text-sm text-gray-600 hover:text-gray-900"
              onClick={()=>setShowLoginModal(false)}
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="max-w-7xl mx-auto">
        {tab === 'products' && <Products apiBase={PRODUCTS_API} user={user} onAdd={item=>{setCart(c=>{const ex=c.find(i=>i.id===item.id); if(ex){return c.map(i=>i.id===item.id?{...i,qty:i.qty+1}:i)}; return [...c,{...item,qty:1}]} )}} setTab={setTab} showLogin={()=>{setShowLoginModal(true); setLoginMode('login')}} />}
        {tab === 'cart' && <Cart cart={cart} setCart={setCart} cartApi={CART_API} paymentApi={PAYMENT_API} token={token} user={user} showLogin={()=>{setShowLoginModal(true); setLoginMode('login')}} />}
        {tab === 'profile' && user && (
          <div className="p-6">
            <div className="bg-white rounded shadow p-6 max-w-md">
              <h2 className="text-2xl font-bold mb-4">My Profile</h2>
              <div className="space-y-2">
                <div><strong>Email:</strong> {user.email}</div>
                <div><strong>ID:</strong> {user.id}</div>
              </div>
              <button className="mt-4 px-4 py-2 bg-red-600 text-white rounded" onClick={clearToken}>
                Logout
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}

function LoginForm({onSubmit, loading}){
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  return (
    <form onSubmit={e=>{e.preventDefault(); onSubmit({email,password})}} className="space-y-3">
      <Input label="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
      <Input label="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded" disabled={loading}>{loading? 'Logging in...' : 'Login'}</button>
    </form>
  )
}

function RegisterForm({onSubmit, loading}){
  const [name,setName] = useState('')
  const [email,setEmail] = useState('')
  const [password,setPassword] = useState('')
  return (
    <form onSubmit={e=>{e.preventDefault(); onSubmit({name,email,password})}} className="space-y-3">
      <Input label="Name" type="text" value={name} onChange={e=>setName(e.target.value)} />
      <Input label="Email" type="email" value={email} onChange={e=>setEmail(e.target.value)} required />
      <Input label="Password" type="password" value={password} onChange={e=>setPassword(e.target.value)} required />
      <button className="w-full px-4 py-2 bg-blue-600 text-white rounded" disabled={loading}>{loading? 'Registering...' : 'Register'}</button>
    </form>
  )
}

function Products({apiBase, user, onAdd, setTab, showLogin}){
  const [products,setProducts] = useState([])
  const [q,setQ] = useState('')
  const [category,setCategory] = useState('')
  const [sort,setSort] = useState('')
  const [loading,setLoading] = useState(false)

  useEffect(()=>{ fetchProducts() },[])
  async function fetchProducts(){
    setLoading(true)
    try{
      const res = await fetch(`${apiBase}/products`)
      const data = await res.json()
      setProducts(data||[])
    }catch(e){ console.error(e) }
    setLoading(false)
  }

  const categories = Array.from(new Set(products.map(p=>p.category).filter(Boolean)))

  const filtered = products.filter(p=>{
    if(q && !(p.name||p.title||'').toLowerCase().includes(q.toLowerCase())) return false
    if(category && p.category!==category) return false
    return true
  }).sort((a,b)=>{
    if(sort==='price-asc') return (a.price||0)-(b.price||0)
    if(sort==='price-desc') return (b.price||0)-(a.price||0)
    return 0
  })

  function addToCart(p){ if(!user) { showLogin(); return; } onAdd({id:p.id,name:p.name||p.title,price:p.price||0}) }

  return (
    <div className="p-6">
      <div className="flex gap-4 mb-6">
        <input value={q} onChange={e=>setQ(e.target.value)} placeholder="Search products..." className="flex-1 px-3 py-2 border rounded" />
        <select value={category} onChange={e=>setCategory(e.target.value)} className="px-3 py-2 border rounded">
          <option value="">All categories</option>
          {categories.map(c=> <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={sort} onChange={e=>setSort(e.target.value)} className="px-3 py-2 border rounded">
          <option value="">Sort</option>
          <option value="price-asc">Price Low to High</option>
          <option value="price-desc">Price High to Low</option>
        </select>
      </div>

      {loading? <div className="text-center py-8">Loading products...</div> : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {filtered.length? filtered.map(p=> (
            <div key={p.id} className="p-4 bg-white rounded shadow hover:shadow-lg transition">
              <div className="h-40 bg-gray-200 rounded mb-2 flex items-center justify-center text-3xl">📦</div>
              <h3 className="font-semibold truncate">{p.name||p.title}</h3>
              <div className="text-sm text-gray-600 truncate">{p.description}</div>
              <div className="mt-2 font-bold text-lg">${(p.price||0).toFixed(2)}</div>
              <button className="mt-2 w-full px-3 py-2 bg-blue-600 text-white rounded hover:bg-blue-700" onClick={()=>addToCart(p)}>
                {user?'Add to cart':'Login to add'}
              </button>
            </div>
          )) : <div className="col-span-full text-center py-8 text-gray-500">No products found</div>}
        </div>
      )}
    </div>
  )
}

function Cart({cart, setCart, cartApi, paymentApi, token, user, showLogin}){
  const [loading, setLoading] = useState(false)

  const total = cart.reduce((sum, item) => sum + (item.price * item.qty), 0)

  async function checkout(){
    if(!user) { showLogin(); return; }
    if(!cart.length) { alert('Cart empty'); return; }
    if(!token){ alert('Please login again'); return; }
    setLoading(true)
    try{
      const res = await fetch(`${paymentApi}/payments`,{
        method:'POST',
        headers:{'Content-Type':'application/json', Authorization:`Bearer ${token}`},
        body:JSON.stringify({amount: total, cart})
      })
      const data = await res.json()
      alert('Payment result: '+JSON.stringify(data))
      setCart([])
    }catch(e){ alert('Checkout failed: '+e.message) }
    setLoading(false)
  }

  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold mb-6">Shopping Cart</h1>
      {cart.length? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded shadow p-6">
            <div className="space-y-4">
              {cart.map(item=> (
                <div key={item.id} className="flex justify-between items-center p-4 border-b">
                  <div>
                    <div className="font-semibold">{item.name}</div>
                    <div className="text-sm text-gray-600">${item.price.toFixed(2)} each</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-2">
                      <button onClick={()=>setCart(c=>c.map(i=>i.id===item.id?{...i,qty:Math.max(1,i.qty-1)}:i))} className="px-2 py-1 bg-gray-200 rounded">-</button>
                      <span className="px-4">{item.qty}</span>
                      <button onClick={()=>setCart(c=>c.map(i=>i.id===item.id?{...i,qty:i.qty+1}:i))} className="px-2 py-1 bg-gray-200 rounded">+</button>
                    </div>
                    <div className="font-semibold">${(item.price*item.qty).toFixed(2)}</div>
                    <button onClick={()=>setCart(c=>c.filter(i=>i.id!==item.id))} className="px-3 py-1 bg-red-600 text-white rounded">Remove</button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded shadow p-6 h-fit">
            <h2 className="font-bold text-lg mb-4">Order Summary</h2>
            <div className="space-y-2 mb-4">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>${total.toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>Shipping:</span>
                <span>Free</span>
              </div>
              <div className="border-t pt-2 flex justify-between font-bold text-lg">
                <span>Total:</span>
                <span>${total.toFixed(2)}</span>
              </div>
            </div>
            <button 
              className="w-full px-4 py-3 bg-green-600 text-white rounded font-bold hover:bg-green-700 disabled:bg-gray-400"
              onClick={checkout}
              disabled={loading}
            >
              {loading? 'Processing...':'Checkout'}
            </button>
            {!user && <div className="text-sm text-gray-600 mt-2 text-center">Please login to checkout</div>}
          </div>
        </div>
      ) : (
        <div className="bg-white rounded shadow p-12 text-center">
          <div className="text-6xl mb-4">🛒</div>
          <p className="text-gray-600 mb-4">Your cart is empty</p>
          <button className="px-6 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">Continue Shopping</button>
        </div>
      )}
    </div>
  )
}

