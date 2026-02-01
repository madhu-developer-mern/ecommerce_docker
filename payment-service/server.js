const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 4004;
const DATA_FILE = path.join(__dirname, 'data', 'payments.json');
const SECRET = process.env.SECRET || 'MY_SECRET_KEY';

const app = express(); app.use(cors()); app.use(bodyParser.json());
async function readPayments(){ try{ const raw = await fs.readFile(DATA_FILE,'utf8'); return JSON.parse(raw);}catch(e){ return []; } }
async function writePayments(p){ await fs.mkdir(path.dirname(DATA_FILE),{recursive:true}); await fs.writeFile(DATA_FILE, JSON.stringify(p,null,2)); }
function auth(req,res,next){ const h=req.headers.authorization; if(!h) return res.status(401).json({error:'no token'}); const token=h.split(' ')[1]; try{ req.user=jwt.verify(token,SECRET); next(); }catch(e){ return res.status(401).json({error:'invalid token'}); } }

async function createPayment(req,res){
  const { amount, cart } = req.body;
  const numericAmount = Number(amount);
  if(!amount || Number.isNaN(numericAmount) || numericAmount <= 0) return res.status(400).json({error:'amount must be > 0'});
  const payments = await readPayments();
  const payment = { id: uuidv4(), userId: req.user.id, amount: numericAmount, cart: cart||[], status: 'paid', createdAt: new Date().toISOString() };
  payments.push(payment); await writePayments(payments);
  res.json(payment);
}

app.post('/pay', auth, createPayment);          // original path
app.post('/payments', auth, createPayment);     // alias for frontend

app.get('/payments', auth, async (req,res)=>{ const payments = await readPayments(); res.json(payments.filter(p=>p.userId===req.user.id)); });

app.get('/health', (_req,res)=>{ res.json({ status:'ok' }); });

app.listen(PORT, ()=> console.log(`Payment service running on ${PORT}`));
