import fs from 'node:fs';
import path from 'node:path';

const DATA_DIR = path.resolve('data');
const DB_FILE = path.join(DATA_DIR, 'store.json');

const DEFAULT_DB = {
  vehicleTypes: [
    {
      id: 'mini-tempo',
      label: 'Mini Tempo (3W Cargo)',
      capacityKg: 500,
      baseFare: 119,
      perKmFare: 19,
      waitingPer15Min: 29
    },
    {
      id: 'pickup-1t',
      label: 'Pickup Truck (1T)',
      capacityKg: 1000,
      baseFare: 179,
      perKmFare: 24,
      waitingPer15Min: 39
    },
    {
      id: 'pickup-1_5t',
      label: 'Pickup Truck (1.5T)',
      capacityKg: 1500,
      baseFare: 229,
      perKmFare: 29,
      waitingPer15Min: 49
    }
  ],
  drivers: [
    { id: 'd1', name: 'Ravi Kumar', vehicleType: 'mini-tempo', rating: 4.8, etaMin: 8 },
    { id: 'd2', name: 'Imran Shaikh', vehicleType: 'pickup-1t', rating: 4.7, etaMin: 11 },
    { id: 'd3', name: 'Nitin Patil', vehicleType: 'pickup-1_5t', rating: 4.9, etaMin: 16 },
    { id: 'd4', name: 'Suresh Yadav', vehicleType: 'mini-tempo', rating: 4.6, etaMin: 6 }
  ],
  bookings: []
};

function ensureDb() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(DEFAULT_DB, null, 2));
  }
}

export function readDb() {
  ensureDb();
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf-8'));
}

export function writeDb(db) {
  fs.writeFileSync(DB_FILE, JSON.stringify(db, null, 2));
}

export function resetDb() {
  writeDb(structuredClone(DEFAULT_DB));
}
