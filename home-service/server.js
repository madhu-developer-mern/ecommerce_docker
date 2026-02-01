const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 4002;
const DATA_FILE = path.join(__dirname, 'data', 'products.json');
const SECRET = process.env.SECRET || 'MY_SECRET_KEY';

const app = express(); app.use(cors()); app.use(bodyParser.json());

async function readProducts(){ try{ const raw = await fs.readFile(DATA_FILE,'utf8'); return JSON.parse(raw);}catch(e){ return []; } }
async function writeProducts(p){ await fs.mkdir(path.dirname(DATA_FILE),{recursive:true}); await fs.writeFile(DATA_FILE, JSON.stringify(p,null,2)); }

function auth(req,res,next){ const h=req.headers.authorization; if(!h) return res.status(401).json({error:'no token'}); const token=h.split(' ')[1]; try{ req.user=jwt.verify(token,SECRET); next(); }catch(e){ return res.status(401).json({error:'invalid token'}); } }

app.get('/products', async (req,res)=>{ const p=await readProducts(); res.json(p); });
app.post('/products', auth, async (req,res)=>{ const { title, price, description } = req.body; if(!title) return res.status(400).json({error:'title required'}); const numericPrice = Number(price ?? 0); if(Number.isNaN(numericPrice) || numericPrice < 0) return res.status(400).json({error:'price must be >= 0'}); const products = await readProducts(); const prod = { id: uuidv4(), title: String(title).trim(), description: description||'', price: numericPrice }; products.push(prod); await writeProducts(products); res.json(prod); });

app.get('/health', (_req,res)=>{ res.json({ status:'ok' }); });

app.listen(PORT, ()=> console.log(`Home service (products) running on ${PORT}`));
