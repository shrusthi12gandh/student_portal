require('dotenv').config();

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const client = require('prom-client');

const app = express();

/* ---------- MIDDLEWARE ---------- */
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true })); // ✅ IMPORTANT FIX

/* ---------- SERVE FRONTEND ---------- */
app.use(express.static(path.join(__dirname, 'frontend')));

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'frontend', 'index.html'));
});

/* ---------- PROMETHEUS METRICS ---------- */
client.collectDefaultMetrics();

app.get('/metrics', async (req, res) => {
  res.set('Content-Type', client.register.contentType);
  res.end(await client.register.metrics());
});

/* ---------- MONGODB ---------- */
mongoose.connect(process.env.MONGO_URI)
  .then(() => console.log('✅ MongoDB connected'))
  .catch(err => console.error('❌ MongoDB error:', err));

/* ---------- USER MODEL ---------- */
const User = mongoose.model(
  'User',
  new mongoose.Schema({
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true },
    password: { type: String, required: true }
  })
);

/* ---------- SIGNUP ---------- */
app.post('/signup', async (req, res) => {
  try {
    console.log('Signup body:', req.body); // 🔍 Debug log

    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).send('All fields required');
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(400).send('User already exists');
    }

    await new User({ name, email, password }).save();
    res.status(201).send('Signup successful');

  } catch (err) {
    console.error('Signup error:', err);
    res.status(500).send('Server error');
  }
});

/* ---------- LOGIN ---------- */
app.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email, password });
    if (!user) {
      return res.status(401).send('Invalid credentials');
    }

    res.send('Login successful');

  } catch (err) {
    console.error('Login error:', err);
    res.status(500).send('Server error');
  }
});

/* ---------- START SERVER ---------- */
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
});
