const express = require('express');
const WebSocket = require('ws');
const http = require('http');
const path = require('path');
const DMX = require('dmx');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.get('/calibration', (req, res) => res.sendFile(path.join(__dirname, 'calibration.html')));
app.use(express.static(__dirname));

const DMX_PORT = process.env.DMX_PORT || '/dev/ttyUSB0';

const dmx = new DMX();
let universe = null;

try {
  universe = dmx.addUniverse('main', 'enttec-open-usb-dmx', DMX_PORT);
  console.log(`DMX ready on ${DMX_PORT}`);
} catch (e) {
  console.warn(`DMX init failed: ${e.message}`);
}

wss.on('connection', (ws) => {
  console.log('Browser connected');
  ws.on('message', (msg) => {
    try {
      const { channels } = JSON.parse(msg.toString());
      if (!channels) return;
      if (universe) universe.update(channels);
      for (const [ch, val] of Object.entries(channels)) {
        process.stdout.write(`Ch ${String(ch).padStart(3)}: ${String(val).padStart(3)}\n`);
      }
    } catch (e) {
      console.error('Parse error:', e.message);
    }
  });
  ws.on('close', () => console.log('Browser disconnected'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`\nDMX Map running → http://localhost:${PORT}\n`);
});
