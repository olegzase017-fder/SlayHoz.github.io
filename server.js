/**
 * Сервер портала ЛесХоз
 * — раздача статики
 * — конфиг Supabase из .env
 * — резервный API в JSON (если Supabase не настроен)
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
const FILES = {
  submissions: path.join(DATA_DIR, 'submissions.json'),
  users: path.join(DATA_DIR, 'users.json'),
  orders: path.join(DATA_DIR, 'orders.json'),
};

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors({ origin: true }));
app.use(express.json());

function readJson(filePath) {
  try {
    const data = fs.readFileSync(filePath, 'utf8');
    return JSON.parse(data);
  } catch (e) {
    if (e.code === 'ENOENT') return [];
    return [];
  }
}

function writeJson(filePath, data) {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function appendToFile(fileKey, item) {
  const filePath = FILES[fileKey];
  const data = readJson(filePath);
  data.push(item);
  writeJson(filePath, data);
}

function emailExistsInUsers(email) {
  const users = readJson(FILES.users);
  return users.some(u => (u.email || '').toLowerCase() === (email || '').toLowerCase());
}

const DEFAULT_SUPABASE_URL = 'https://afnhrintqkdgcnlqwvtn.supabase.co';
const DEFAULT_DASHBOARD_URL = 'https://supabase.com/dashboard/project/afnhrintqkdgcnlqwvtn/editor';

function buildSupabaseConfig() {
  const url = process.env.SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const anonKey = (process.env.SUPABASE_ANON_KEY || '').trim();
  const hasEnv = url && anonKey.length > 20;
  return {
    url,
    anonKey,
    dashboardUrl: process.env.SUPABASE_DASHBOARD_URL || DEFAULT_DASHBOARD_URL,
    enabled: hasEnv,
  };
}

app.get('/supabase-config.js', (req, res) => {
  res.type('application/javascript');
  const config = buildSupabaseConfig();
  if (config.enabled) {
    res.send(`window.SUPABASE_CONFIG = ${JSON.stringify(config)};`);
    return;
  }
  res.sendFile(path.join(__dirname, 'supabase-config.js'));
});

app.get('/api/health', (req, res) => {
  const config = buildSupabaseConfig();
  res.json({
    status: 'ok',
    timestamp: new Date().toISOString(),
    supabase: config.enabled ? 'configured' : 'not_configured',
  });
});

app.post('/api/submit', (req, res) => {
  try {
    const { formType, ...formData } = req.body;
    const type = formType || 'order';
    const submission = {
      ...formData,
      formType: type,
      submittedAt: new Date().toISOString(),
    };

    appendToFile('submissions', submission);

    if (type === 'user') {
      const email = formData.email || formData.regEmail;
      if (emailExistsInUsers(email)) {
        return res.status(409).json({
          success: false,
          message: 'Пользователь с таким email уже зарегистрирован',
        });
      }
      appendToFile('users', {
        email,
        firstName: formData.firstName || formData.regName || '',
        lastName: formData.lastName || formData.regSurname || '',
        department: formData.department || formData.regDepartment || null,
        registeredAt: new Date().toISOString(),
      });
    } else if (type === 'order') {
      appendToFile('orders', { ...formData, createdAt: new Date().toISOString() });
    }

    res.json({ success: true, message: 'Данные сохранены' });
  } catch (err) {
    console.error('Submit error:', err);
    res.status(500).json({ success: false, message: 'Ошибка сохранения' });
  }
});

app.use(express.static(__dirname));

app.listen(PORT, () => {
  const config = buildSupabaseConfig();
  console.log(`Сервер: http://localhost:${PORT}`);
  console.log(config.enabled ? 'Supabase: подключён через .env' : 'Supabase: укажите SUPABASE_URL и SUPABASE_ANON_KEY в .env');
});
