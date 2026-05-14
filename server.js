const express = require('express');
const fs = require('fs');
const path = require('path');
const { randomBytes } = require('crypto');

const app = express();
const DATA_FILE = path.join(__dirname, 'data.json');

function loadData() {
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } catch {
    return { events: {} };
  }
}

function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

// Create event
app.post('/api/events', (req, res) => {
  const { name, dates, startHour, endHour } = req.body;
  if (!name?.trim() || !Array.isArray(dates) || dates.length === 0) {
    return res.status(400).json({ error: 'Invalid request' });
  }

  const id = randomBytes(4).toString('hex');
  const data = loadData();

  data.events[id] = {
    id,
    name: name.trim(),
    dates,
    startHour: Number(startHour) || 8,
    endHour: Number(endHour) || 22,
    responses: {},
    createdAt: new Date().toISOString()
  };

  saveData(data);
  res.json({ id });
});

// Get event + responses
app.get('/api/events/:id', (req, res) => {
  const data = loadData();
  const event = data.events[req.params.id];
  if (!event) return res.status(404).json({ error: 'Event not found' });

  res.json({
    id: event.id,
    name: event.name,
    dates: event.dates,
    startHour: event.startHour,
    endHour: event.endHour,
    responses: Object.values(event.responses)
  });
});

// Submit / update response
app.post('/api/events/:id/respond', (req, res) => {
  const { name, slots } = req.body;
  if (!name?.trim() || !Array.isArray(slots)) {
    return res.status(400).json({ error: 'Invalid request' });
  }

  const data = loadData();
  const event = data.events[req.params.id];
  if (!event) return res.status(404).json({ error: 'Event not found' });

  event.responses[name.trim()] = {
    name: name.trim(),
    slots,
    updatedAt: new Date().toISOString()
  };

  saveData(data);
  res.json({ success: true });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n✅ เช็คเวลาว่าง กำลังทำงานที่ http://localhost:${PORT}`);
  console.log(`   เปิดลิงก์นี้ในเบราว์เซอร์เพื่อสร้างตาราง\n`);
});
