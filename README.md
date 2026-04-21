# City Cargo Booking App

A full-stack web app to book **mini tempos and pickup trucks on-demand** for furniture, appliances, and bulk goods transport within a city.

## What this app solves
- Transparent fare estimation before booking.
- Digital booking for unorganized cargo transport.
- Instant driver assignment and ETA display.
- Live booking dashboard with status updates.

## Core capabilities
- **Vehicle classes**: Mini tempo, 1-ton pickup, 1.5-ton pickup.
- **Smart fare engine**: base + distance + helpers + floor/stair handling + surge windows.
- **Booking flow**: customer details, addresses, load notes, quote, confirm booking.
- **Operations view**: list all bookings and update delivery status.

## Tech stack
- Backend: Node.js native HTTP server (no external dependencies)
- Frontend: Vanilla HTML/CSS/JS single-page UI
- Persistence: JSON file (`data/store.json`) for simplicity

## Run locally
```bash
npm start
```

Then open: `http://localhost:3000`

## API overview
- `GET /api/vehicle-types`
- `GET /api/drivers/nearby?vehicleType=mini-tempo`
- `POST /api/quotes`
- `POST /api/bookings`
- `GET /api/bookings`
- `GET /api/bookings/:id`
- `PATCH /api/bookings/:id/status`

## Example quote payload
```json
{
  "vehicleTypeId": "pickup-1t",
  "distanceKm": 12,
  "helpers": 1,
  "floors": 2
}
```
