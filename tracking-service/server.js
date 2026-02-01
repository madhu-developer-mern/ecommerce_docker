const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 4005;
const DATA_FILE = path.join(__dirname, 'data', 'trackings.json');
const SECRET = process.env.SECRET || 'MY_SECRET_KEY';

const app = express(); app.use(cors()); app.use(bodyParser.json());
async function readTrackings(){ try{ const raw = await fs.readFile(DATA_FILE,'utf8'); return JSON.parse(raw);}catch(e){ return []; } }
async function writeTrackings(t){ await fs.mkdir(path.dirname(DATA_FILE),{recursive:true}); await fs.writeFile(DATA_FILE, JSON.stringify(t,null,2)); }
function auth(req,res,next){ const h=req.headers.authorization; if(!h) return res.status(401).json({error:'no token'}); const token=h.split(' ')[1]; try{ req.user=jwt.verify(token,SECRET); next(); }catch(e){ return res.status(401).json({error:'invalid token'}); } }

app.post('/track', auth, async (req,res)=>{ const { orderId } = req.body; if(!orderId) return res.status(400).json({error:'orderId required'}); const all = await readTrackings(); const t = { id: uuidv4(), orderId, status: 'created', history: [{ status: 'created', at: new Date().toISOString() }], createdAt: new Date().toISOString() }; all.push(t); await writeTrackings(all); res.json(t); });

app.patch('/track/:id', auth, async (req,res)=>{ const { status } = req.body; const id = req.params.id; if(!status) return res.status(400).json({error:'status required'}); const all = await readTrackings(); const t = all.find(x=>x.id===id); if(!t) return res.status(404).json({error:'not found'}); t.status = status; t.history.push({ status, at: new Date().toISOString() }); await writeTrackings(all); res.json(t); });

app.get('/track/:id', auth, async (req,res)=>{ const id = req.params.id; const all = await readTrackings(); const t = all.find(x=>x.id===id); if(!t) return res.status(404).json({error:'not found'}); res.json(t); });

app.get('/track/order/:orderId', auth, async (req,res)=>{ const orderId=req.params.orderId; const all = await readTrackings(); const t = all.find(x=>x.orderId===orderId); if(!t) return res.status(404).json({error:'not found'}); res.json(t); });

app.get('/health', (_req,res)=>{ res.json({ status:'ok' }); });

app.listen(PORT, ()=> console.log(`Tracking service running on ${PORT}`));
