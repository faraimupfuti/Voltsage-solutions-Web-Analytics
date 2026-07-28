require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');

const authRoutes = require('./routes/auth');
const siteRoutes = require('./routes/sites');
const collectRoutes = require('./routes/collect');
const statsRoutes = require('./routes/stats');

const app = express();

app.use(cors()); // collect + dashboard both need cross-origin access
app.use(express.json({ limit: '100kb' }));

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// Serves the tracking snippet directly from the API so there's nothing
// separate to host — sites just point at {API_URL}/tracker.js
app.get('/tracker.js', (req, res) => {
  res.type('application/javascript');
  res.sendFile(path.join(__dirname, '..', '..', 'tracker', 'script.js'));
});

app.use('/api/auth', authRoutes);
app.use('/api/sites', siteRoutes);
app.use('/api/collect', collectRoutes);
app.use('/api/stats', statsRoutes);

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Analytics API listening on port ${PORT}`));
