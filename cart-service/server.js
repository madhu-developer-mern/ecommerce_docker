const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 4003;
const DATA_FILE = path.join(__dirname, 'data', 'carts.json');
const SECRET = process.env.SECRET || 'MY_SECRET_KEY';

const app = express(); app.use(cors()); app.use(bodyParser.json());
async function readCarts(){ try{ const raw = await fs.readFile(DATA_FILE,'utf8'); return JSON.parse(raw);}catch(e){ return {}; } }
async function writeCarts(c){ await fs.mkdir(path.dirname(DATA_FILE),{recursive:true}); await fs.writeFile(DATA_FILE, JSON.stringify(c,null,2)); }

function auth(req,res,next){ const h=req.headers.authorization; if(!h) return res.status(401).json({error:'no token'}); const token=h.split(' ')[1]; try{ req.user=jwt.verify(token,SECRET); next(); }catch(e){ return res.status(401).json({error:'invalid token'}); } }

app.get('/cart', auth, async (req,res)=>{ const carts = await readCarts(); const cart = carts[req.user.id] || []; res.json(cart); });

app.post('/cart/add', auth, async (req,res)=>{
  const { productId, qty } = req.body; if(!productId) return res.status(400).json({error:'productId required'});
  const carts = await readCarts(); const userCart = carts[req.user.id] || [];
  userCart.push({ id: uuidv4(), productId, qty: qty||1 }); carts[req.user.id] = userCart; await writeCarts(carts);
  res.json(userCart);
});

app.post('/cart/remove', auth, async (req,res)=>{
  const { itemId } = req.body; if(!itemId) return res.status(400).json({error:'itemId required'});
  const carts = await readCarts(); const userCart = carts[req.user.id] || [];
  const nextCart = userCart.filter(i=>i.id!==itemId);
  carts[req.user.id] = nextCart; await writeCarts(carts);
  res.json(nextCart);
});

app.post('/cart/clear', auth, async (req,res)=>{ const carts = await readCarts(); carts[req.user.id] = []; await writeCarts(carts); res.json([]); });

app.get('/health', (_req,res)=>{ res.json({ status:'ok' }); });

app.listen(PORT, ()=> console.log(`Cart service running on ${PORT}`));
