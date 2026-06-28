const http = require('http');
const WebSocket = require('ws');

const server = http.createServer(function(req, res) {
  res.writeHead(200);
  res.end('Volleyball Duel WebSocket server is running.');
});

const wss = new WebSocket.Server({ server: server });
const rooms = {};

wss.on('connection', function(ws, req) {
  const url = new URL(req.url, 'http://' + req.headers.host);
  const room = url.searchParams.get('room');
  const role = url.searchParams.get('role');

  if (!room || !role || (role !== 'host' && role !== 'client')) {
    ws.close();
    return;
  }

  if (!rooms[room]) rooms[room] = {};
  rooms[room][role] = ws;
  ws.roomCode = room;
  ws.role = role;

  if (role === 'client' && rooms[room].host && rooms[room].host.readyState === WebSocket.OPEN) {
    rooms[room].host.send(JSON.stringify({ type: 'peer_joined' }));
  }

  ws.on('message', function(data) {
    const other = ws.role === 'host' ? rooms[room].client : rooms[room].host;
    if (other && other.readyState === WebSocket.OPEN) {
      other.send(data);
    }
  });

  ws.on('close', function() {
    if (rooms[room]) {
      const other = ws.role === 'host' ? rooms[room].client : rooms[room].host;
      if (other && other.readyState === WebSocket.OPEN) {
        other.send(JSON.stringify({ type: 'peer_left' }));
      }
      delete rooms[room][ws.role];
      if (!rooms[room].host && !rooms[room].client) delete rooms[room];
    }
  });
});

const PORT = process.env.PORT || 8080;
server.listen(PORT, function() { console.log('WebSocket server listening on port ' + PORT); });