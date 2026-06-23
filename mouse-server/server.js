import express from 'express';
import { WebSocketServer } from 'ws';
import { createServer } from 'http';
import robot from 'robotjs';
import QRCode from 'qrcode';
import ip from 'ip';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Disable the mouse failsafe - we want real-time control
robot.setMouseDelay(0);

const app = express();
const httpServer = createServer(app);
const wsPort = 8765;
const wss = new WebSocketServer({ port: wsPort });

// Track active connections
const activeConnections = new Set();

// Get local IP address
function getLocalIP() {
  try {
    return ip.address();
  } catch (error) {
    return '127.0.0.1';
  }
}

// Serve static HTML client
app.get('/', (req, res) => {
  const htmlPath = path.join(__dirname, 'web_client.html');
  try {
    const content = fs.readFileSync(htmlPath, 'utf-8');
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(content);
  } catch (error) {
    res.status(404).send('Error: web_client.html not found');
  }
});

// WebSocket handler for mouse control
wss.on('connection', (ws, req) => {
  const clientIP = req.socket.remoteAddress;
  console.log(`\n[🟢 WebSocket] Dispositivo conectado desde: ${clientIP}:${req.socket.remotePort}`);
  activeConnections.add(ws);

  ws.on('message', (message) => {
    try {
      const data = JSON.parse(message);
      const msgType = data.type;

      switch (msgType) {
        case 'move':
          const dx = parseFloat(data.dx || 0);
          const dy = parseFloat(data.dy || 0);
          const currentPos = robot.getMousePos();
          robot.moveMouse(currentPos.x + dx, currentPos.y + dy);
          break;

        case 'click':
          const button = data.button || 'left';
          robot.click(button);
          break;

        case 'scroll':
          const scrollDy = parseInt(data.dy || 0);
          // Robot.js scroll: positive = up, negative = down
          robot.scrollMouse(0, -scrollDy);
          break;

        case 'mousedown':
          const downBtn = data.button || 'left';
          robot.mouseToggle('down', downBtn);
          break;

        case 'mouseup':
          const upBtn = data.button || 'left';
          robot.mouseToggle('up', upBtn);
          break;

        case 'key': {
          const key = data.key;
          if (!key) break;

          // Map special keys to robotjs equivalents
          const specialKeys = {
            'BACKSPACE': 'backspace',
            'ENTER': 'enter',
            'RETURN': 'enter',
            'SPACE': 'space',
            ' ': 'space',
            'TAB': 'tab',
            'ESCAPE': 'escape',
            'ESC': 'escape',
            'DELETE': 'delete',
            'DEL': 'backspace',
            'ARROWUP': 'up',
            'ARROWDOWN': 'down',
            'ARROWLEFT': 'left',
            'ARROWRIGHT': 'right',
            'HOME': 'home',
            'END': 'end',
            'PAGEUP': 'pageup',
            'PAGEDOWN': 'pagedown',
          };

          const upperKey = key.toUpperCase();
          if (specialKeys[upperKey]) {
            robot.keyTap(specialKeys[upperKey]);
          } else if (key.length === 1) {
            // Single regular character - type it directly
            robot.typeString(key);
          } else {
            // Multi-char string (emoji or composed character)
            try {
              robot.typeString(key);
            } catch (e) {
              // Silently ignore unsupported characters
            }
          }
          break;
        }

        default:
          // Unknown command type
          break;
      }
    } catch (error) {
      // Silently catch errors (e.g., out of bounds)
    }
  });

  ws.on('close', () => {
    console.log(`\n[🔴 WebSocket] Dispositivo desconectado: ${clientIP}`);
    activeConnections.delete(ws);
  });

  ws.on('error', (error) => {
    // Silently catch websocket errors
  });
});

// Start server
const httpPort = 8080;
const localIP = getLocalIP();

const webUrl = `http://${localIP}:${httpPort}`;
const wsUrl = `ws://${localIP}:${wsPort}`;

// Start HTTP server
httpServer.listen(httpPort, '0.0.0.0', async () => {
  console.log('\n' + '='.repeat(60));
  console.log('        🚀 SERVIDOR MOUSE DIGITAL INICIADO CORRECTAMENTE 🚀');
  console.log('='.repeat(60));
  console.log(`\n💻 IP Local del Servidor: ${localIP}`);
  console.log(`🌐 Cliente Web (Abre en tu celular): ${webUrl}`);
  console.log(`🔌 Servidor WebSocket (App Móvil):   ${wsUrl}`);
  console.log('\n📱 Escanea el código QR inferior con tu celular para conectar al instante:\n');

  // Generate and display QR code
  try {
    const qrAscii = await QRCode.toString(webUrl, {
      errorCorrectionLevel: 'L',
      type: 'terminal',
      quality: 0.95,
    });
    console.log(qrAscii);
  } catch (error) {
    console.log(`[Código QR no disponible: ${error.message}]`);
  }

  console.log('='.repeat(60));
  console.log('Presiona Ctrl+C en esta terminal para detener el servidor.');
  console.log('='.repeat(60) + '\n');
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\n👋 Servidor apagado ordenadamente. ¡Hasta luego!');
  httpServer.close();
  process.exit(0);
});
