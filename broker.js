// broker.mjs
import dotenv from 'dotenv';
dotenv.config(); // Load environment variables

import aedesFn from 'aedes';
import net from 'net';
import ws from 'websocket-stream';
import http from 'http';

const aedes = aedesFn();

// Ports
const tcpPort = process.env.MQTT_TCP_PORT || 1883;
const wsPort = process.env.MQTT_WS_PORT || 9001;

// 🔐 Optional: Username/Password authentication
aedes.authenticate = (client, username, password, callback) => {
  const pwd = password ? password.toString() : '';
  if (username === process.env.MQTT_USER && pwd === process.env.MQTT_PASS) {
    console.log(`🔐 Authenticated: ${client.id}`);
    callback(null, true);
  } else {
    console.log(`❌ Auth failed for ${client.id}`);
    callback(new Error('Auth failed'), false);
  }
};

// 🛰️ TCP broker for ESP32
const server = net.createServer(aedes.handle);
server.listen(tcpPort, () => {
  console.log(`🚀 MQTT TCP broker started on port ${tcpPort}`);
});

// 🌐 WebSocket broker for browsers/backends
const httpServer = http.createServer();
ws.createServer({ server: httpServer }, aedes.handle);
httpServer.listen(wsPort, () => {
  console.log(`🚀 MQTT WebSocket broker started on port ${wsPort}`);
});

// 📢 Events for monitoring
aedes.on('client', (c) => console.log('👤 Connected:', c.id));
aedes.on('clientDisconnect', (c) => console.log('❌ Disconnected:', c.id));
aedes.on('publish', (packet, c) => {
  if (c) {
    console.log(`📩 ${c.id} -> ${packet.topic}: ${packet.payload.toString()}`);
  }
});

// 🛑 Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n🛑 Shutting down broker...');
  server.close(() => {
    httpServer.close(() => {
      aedes.close(() => {
        console.log('✅ Broker closed');
        process.exit(0);
      });
    });
  });
});
