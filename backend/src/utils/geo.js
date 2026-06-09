export function pointWkt(lng, lat) {
  return `SRID=4326;POINT(${lng} ${lat})`;
}

export function parseLocation(body) {
  const lat = Number(body.lat ?? body.latitude);
  const lng = Number(body.lng ?? body.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    const err = new Error("lat and lng are required");
    err.status = 400;
    throw err;
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    const err = new Error("Invalid coordinates");
    err.status = 400;
    throw err;
  }
  return { lat, lng };
}
