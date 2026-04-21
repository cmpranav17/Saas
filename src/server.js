import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { estimateFare } from './fare.js';
import { readDb, writeDb } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const publicDir = path.resolve(__dirname, '../public');
const PORT = process.env.PORT || 3000;

function sendJson(res, code, payload) {
  res.writeHead(code, { 'Content-Type': 'application/json', 'Access-Control-Allow-Origin': '*' });
  res.end(JSON.stringify(payload));
}

function getVehicleType(db, vehicleTypeId) {
  return db.vehicleTypes.find((v) => v.id === vehicleTypeId);
}

function collectBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON'));
      }
    });
    req.on('error', reject);
  });
}

function serveStatic(req, res) {
  const requested = req.url === '/' ? '/index.html' : req.url;
  const filePath = path.normalize(path.join(publicDir, requested));
  if (!filePath.startsWith(publicDir)) {
    res.writeHead(403);
    res.end('Forbidden');
    return true;
  }

  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    return false;
  }

  const ext = path.extname(filePath);
  const contentTypes = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'application/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8'
  };

  res.writeHead(200, { 'Content-Type': contentTypes[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
  return true;
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET,POST,PATCH,OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type'
    });
    return res.end();
  }

  try {
    if (req.method === 'GET' && url.pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, service: 'city-cargo-booking' });
    }

    if (req.method === 'GET' && url.pathname === '/api/vehicle-types') {
      return sendJson(res, 200, readDb().vehicleTypes);
    }

    if (req.method === 'GET' && url.pathname === '/api/drivers/nearby') {
      const { vehicleType } = Object.fromEntries(url.searchParams.entries());
      const db = readDb();
      const drivers = vehicleType ? db.drivers.filter((d) => d.vehicleType === vehicleType) : db.drivers;
      return sendJson(res, 200, drivers.sort((a, b) => a.etaMin - b.etaMin));
    }

    if (req.method === 'POST' && url.pathname === '/api/quotes') {
      const { vehicleTypeId, distanceKm, floors = 0, helpers = 0 } = await collectBody(req);
      const db = readDb();
      const vehicleType = getVehicleType(db, vehicleTypeId);
      if (!vehicleType) return sendJson(res, 400, { error: 'Unsupported vehicle type' });

      const quote = estimateFare({
        vehicleType,
        distanceKm: Number(distanceKm),
        floors: Number(floors),
        helpers: Number(helpers)
      });
      return sendJson(res, 200, { vehicleType: vehicleType.label, ...quote });
    }

    if (req.method === 'POST' && url.pathname === '/api/bookings') {
      const body = await collectBody(req);
      const { customerName, customerPhone, pickup, dropoff, vehicleTypeId, distanceKm, notes = '', helpers = 0, floors = 0 } = body;
      if (!customerName || !customerPhone || !pickup || !dropoff || !vehicleTypeId) {
        return sendJson(res, 400, { error: 'Missing required fields' });
      }

      const db = readDb();
      const vehicleType = getVehicleType(db, vehicleTypeId);
      if (!vehicleType) return sendJson(res, 400, { error: 'Unsupported vehicle type' });

      const fare = estimateFare({
        vehicleType,
        distanceKm: Number(distanceKm),
        helpers: Number(helpers),
        floors: Number(floors)
      });

      const assignedDriver = db.drivers
        .filter((d) => d.vehicleType === vehicleTypeId)
        .sort((a, b) => a.etaMin - b.etaMin)[0] || null;

      const now = new Date().toISOString();
      const booking = {
        id: `BK-${crypto.randomUUID().split('-')[0].toUpperCase()}`,
        customerName,
        customerPhone,
        pickup,
        dropoff,
        vehicleTypeId,
        distanceKm,
        helpers,
        floors,
        notes,
        fare,
        status: assignedDriver ? 'driver_assigned' : 'pending_assignment',
        assignedDriver,
        timeline: [
          { status: 'created', at: now },
          assignedDriver ? { status: 'driver_assigned', at: now } : { status: 'pending_assignment', at: now }
        ],
        createdAt: now
      };

      db.bookings.unshift(booking);
      writeDb(db);
      return sendJson(res, 201, booking);
    }

    if (req.method === 'GET' && url.pathname === '/api/bookings') {
      return sendJson(res, 200, readDb().bookings);
    }

    if (req.method === 'GET' && url.pathname.startsWith('/api/bookings/')) {
      const id = url.pathname.split('/').at(-1);
      const booking = readDb().bookings.find((b) => b.id === id);
      if (!booking) return sendJson(res, 404, { error: 'Booking not found' });
      return sendJson(res, 200, booking);
    }

    if (req.method === 'PATCH' && url.pathname.endsWith('/status') && url.pathname.startsWith('/api/bookings/')) {
      const parts = url.pathname.split('/');
      const id = parts[3];
      const { status } = await collectBody(req);
      const allowed = ['driver_arriving', 'in_transit', 'completed', 'cancelled'];
      if (!allowed.includes(status)) return sendJson(res, 400, { error: 'Invalid status update' });

      const db = readDb();
      const booking = db.bookings.find((b) => b.id === id);
      if (!booking) return sendJson(res, 404, { error: 'Booking not found' });
      booking.status = status;
      booking.timeline.push({ status, at: new Date().toISOString() });
      writeDb(db);
      return sendJson(res, 200, booking);
    }

    if (serveStatic(req, res)) {
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not Found' }));
  } catch (error) {
    sendJson(res, 400, { error: error.message || 'Bad request' });
  }
});

server.listen(PORT, () => {
  console.log(`City cargo booking server running at http://localhost:${PORT}`);
});
