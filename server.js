const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

app.use(express.static(path.join(__dirname, 'public')));

let clients = {};
let nextId = 1;

wss.on('connection', (ws) => {
  const id = String(nextId++);
  clients[id] = ws;
  console.log('Client connected', id);

  ws.send(JSON.stringify({ type: 'id', id }));
  ws.send(JSON.stringify({ type: 'participants', participants: Object.keys(clients).filter(x => x !== id) }));

  for (const cid in clients) {
    if (cid !== id) clients[cid].send(JSON.stringify({ type: 'new-peer', id }));
  }

  ws.on('message', (msg) => {
    let data;
    try { data = JSON.parse(msg); } catch { return; }
    if (data.to && clients[data.to]) {
      clients[data.to].send(JSON.stringify({ from: id, type: data.type, payload: data.payload }));
    }
  });

  ws.on('close', () => {
    console.log('Client disconnected', id);
    delete clients[id];
    for (const cid in clients) {
      clients[cid].send(JSON.stringify({ type: 'peer-left', id }));
    }
  });
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => console.log('Sunucu başladı: http://localhost:' + PORT));
