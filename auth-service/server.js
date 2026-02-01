const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs').promises;
const path = require('path');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

const PORT = process.env.PORT || 4001;
const DATA_FILE = path.join(__dirname, 'data', 'users.json');
const SECRET = process.env.SECRET || 'MY_SECRET_KEY';

const app = express();
app.use(cors());
app.use(bodyParser.json());

async function readUsers(){
  try{ const raw = await fs.readFile(DATA_FILE, 'utf8'); return JSON.parse(raw); }catch(e){ return []; }
}
async function writeUsers(users){ await fs.mkdir(path.dirname(DATA_FILE),{recursive:true}); await fs.writeFile(DATA_FILE, JSON.stringify(users,null,2)); }

app.post('/register', async (req,res)=>{
  const { name, email, password } = req.body;
  if(!email || !password) return res.status(400).json({error:'email and password required'});
  const users = await readUsers();
  if(users.find(u=>u.email===email)) return res.status(400).json({error:'email exists'});
  const hashed = await bcrypt.hash(password, 10);
  const user = { id: uuidv4(), name: name||'', email, password: hashed };
  users.push(user); await writeUsers(users);
  const token = jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

app.post('/login', async (req,res)=>{
  const { email, password } = req.body;
  if(!email || !password) return res.status(400).json({error:'email and password required'});
  const users = await readUsers();
  const user = users.find(u=>u.email===email);
  if(!user) return res.status(400).json({error:'invalid credentials'});
  const ok = await bcrypt.compare(password, user.password);
  if(!ok) return res.status(400).json({error:'invalid credentials'});
  const token = jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '7d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

// Convenience endpoint for demos: issues a token for an existing user without password.
// Do not use in production deployments.
app.post('/demo-token', async (req,res)=>{
  const { email } = req.body;
  if(!email) return res.status(400).json({error:'email required'});
  const users = await readUsers();
  const user = users.find(u=>u.email===email);
  if(!user) return res.status(404).json({error:'user not found'});
  const token = jwt.sign({ id: user.id, email: user.email }, SECRET, { expiresIn: '90d' });
  res.json({ token, user: { id: user.id, name: user.name, email: user.email } });
});

function authMiddleware(req,res,next){
  const h = req.headers.authorization; if(!h) return res.status(401).json({error:'no token'});
  const parts = h.split(' '); if(parts.length!==2) return res.status(401).json({error:'malformed token'});
  const token = parts[1];
  try{ const payload = jwt.verify(token, SECRET); req.user = payload; next(); }catch(e){ return res.status(401).json({error:'invalid token'}); }
}

app.get('/verify', authMiddleware, (req,res)=>{
  res.json({ user: req.user });
});

app.get('/health', (_req,res)=>{ res.json({ status: 'ok' }); });

app.listen(PORT, ()=> console.log(`Auth service running on port ${PORT}`));
