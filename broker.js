
import dotenv from 'dotenv';
dotenv.config(); 

import aedesFn from 'aedes';
import net from 'net';
import ws from 'websocket-stream';
import http from 'http';

const aedes = aedesFn();


const tcpPort = process.env.MQTT_TCP_PORT || 1883;
const wsPort = process.env.MQTT_WS_PORT || 9001;


aedes.authenticate = (client, username, password, callback) => {
  const pwd = password ? password.toString() : '';
  if (username === process.env.MQTT_USER && pwd === process.env.MQTT_PASS) {
    console.log(`🔐 Authenticated: ${client.id}`);
    callback(null, true);
  } else {
    console.log(` Auth failed for ${client.id}`);
    callback(new Error('Auth failed'), false);
  }
};


const server = net.createServer(aedes.handle);
server.listen(tcpPort, () => {
  console.log(` MQTT TCP broker started on port ${tcpPort}`);
});


const httpServer = http.createServer();
ws.createServer({ server: httpServer }, aedes.handle);
httpServer.listen(wsPort, () => {
  console.log(`🚀 MQTT WebSocket broker started on port ${wsPort}`);
});


aedes.on('client', (c) => console.log('👤 Connected:', c.id));
aedes.on('clientDisconnect', (c) => console.log(' Disconnected:', c.id));
aedes.on('publish', (packet, c) => {
  if (c) {
    console.log(` ${c.id} -> ${packet.topic}: ${packet.payload.toString()}`);
  }
});


process.on('SIGINT', () => {
  console.log('\n Shutting down broker...');
  server.close(() => {
    httpServer.close(() => {
      aedes.close(() => {
        console.log(' Broker closed');
        process.exit(0);
      });
    });
  });
});
