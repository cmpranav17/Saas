export function getSurgeMultiplier(hourUtc = new Date().getUTCHours()) {
  if ((hourUtc >= 2 && hourUtc <= 5) || (hourUtc >= 17 && hourUtc <= 20)) {
    return 1.25;
  }
  if (hourUtc >= 21 && hourUtc <= 23) {
    return 1.1;
  }
  return 1;
}

export function estimateFare({ vehicleType, distanceKm, floors = 0, helpers = 0, hourUtc }) {
  if (!vehicleType) {
    throw new Error('Vehicle type is required');
  }
  if (!distanceKm || distanceKm <= 0) {
    throw new Error('Distance must be greater than 0');
  }

  const surge = getSurgeMultiplier(hourUtc);
  const distanceFare = vehicleType.perKmFare * distanceKm;
  const helperFee = helpers * 75;
  const floorHandlingFee = floors * 30;
  const subtotal = vehicleType.baseFare + distanceFare + helperFee + floorHandlingFee;
  const finalFare = Math.round(subtotal * surge);

  return {
    currency: 'INR',
    baseFare: vehicleType.baseFare,
    distanceFare: Math.round(distanceFare),
    helperFee,
    floorHandlingFee,
    surgeMultiplier: surge,
    total: finalFare
  };
}
