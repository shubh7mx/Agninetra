import type { HotspotEvent } from "./types";
import { INDIAN_CITIES } from "./india-places";
import { FACILITY_STATE_MAP } from "./facility-states";

export interface GeoLocationInfo {
  city: string;
  state: string;
  displayLocation: string; // e.g. "Jamnagar, Gujarat"
  region: string;
  isKnownFacility: boolean;
}

interface StateBox {
  name: string;
  latMin: number;
  latMax: number;
  lonMin: number;
  lonMax: number;
  capital: string;
}

/**
 * All 28 states + 8 union territories.
 *
 * Resolution uses SMALLEST CONTAINING BOX (not first match), so a tiny UT such
 * as Delhi or Chandigarh can never be swallowed by a larger neighbour, and
 * overlapping borders resolve to the tighter region.
 *
 * Boxes remain approximate: India's borders are not axis-aligned, so a handful
 * of border-straddling points on the open map can still pick a neighbour. Any
 * point that belongs to a known facility is resolved exactly, from
 * FACILITY_STATE_MAP, and never from these boxes.
 */
const STATE_BOUNDS: StateBox[] = [
  { name: "Andhra Pradesh", latMin: 12.6, latMax: 19.25, lonMin: 76.75, lonMax: 84.8, capital: "Visakhapatnam" },
  { name: "Arunachal Pradesh", latMin: 26.6, latMax: 29.5, lonMin: 91.5, lonMax: 97.4, capital: "Itanagar" },
  { name: "Assam", latMin: 24.1, latMax: 28.0, lonMin: 89.7, lonMax: 96.05, capital: "Guwahati" },
  { name: "Bihar", latMin: 24.28, latMax: 27.52, lonMin: 83.3, lonMax: 88.3, capital: "Patna" },
  { name: "Chhattisgarh", latMin: 17.78, latMax: 24.1, lonMin: 80.25, lonMax: 84.4, capital: "Raipur" },
  { name: "Goa", latMin: 14.88, latMax: 15.82, lonMin: 73.68, lonMax: 74.34, capital: "Panaji" },
  { name: "Gujarat", latMin: 20.07, latMax: 24.71, lonMin: 68.15, lonMax: 74.48, capital: "Ahmedabad" },
  { name: "Haryana", latMin: 27.65, latMax: 30.93, lonMin: 74.46, lonMax: 77.6, capital: "Faridabad" },
  { name: "Himachal Pradesh", latMin: 30.37, latMax: 33.26, lonMin: 75.57, lonMax: 79.0, capital: "Shimla" },
  { name: "Jharkhand", latMin: 21.97, latMax: 25.35, lonMin: 83.32, lonMax: 87.97, capital: "Ranchi" },
  { name: "Karnataka", latMin: 11.59, latMax: 18.47, lonMin: 74.05, lonMax: 78.59, capital: "Bengaluru" },
  { name: "Kerala", latMin: 8.29, latMax: 12.8, lonMin: 74.85, lonMax: 77.42, capital: "Kochi" },
  { name: "Madhya Pradesh", latMin: 21.07, latMax: 26.94, lonMin: 74.02, lonMax: 82.81, capital: "Bhopal" },
  { name: "Maharashtra", latMin: 15.6, latMax: 22.03, lonMin: 72.63, lonMax: 80.9, capital: "Mumbai" },
  { name: "Manipur", latMin: 23.83, latMax: 25.7, lonMin: 93.0, lonMax: 94.75, capital: "Imphal" },
  { name: "Meghalaya", latMin: 25.02, latMax: 26.12, lonMin: 89.81, lonMax: 92.8, capital: "Shillong" },
  { name: "Mizoram", latMin: 21.94, latMax: 24.53, lonMin: 92.26, lonMax: 93.45, capital: "Aizawl" },
  { name: "Nagaland", latMin: 25.16, latMax: 27.04, lonMin: 93.32, lonMax: 95.25, capital: "Kohima" },
  { name: "Odisha", latMin: 17.78, latMax: 22.73, lonMin: 81.37, lonMax: 87.53, capital: "Bhubaneswar" },
  { name: "Punjab", latMin: 29.53, latMax: 32.55, lonMin: 73.87, lonMax: 76.94, capital: "Ludhiana" },
  { name: "Rajasthan", latMin: 23.05, latMax: 30.2, lonMin: 69.48, lonMax: 78.27, capital: "Jaipur" },
  { name: "Sikkim", latMin: 27.08, latMax: 28.13, lonMin: 88.0, lonMax: 88.92, capital: "Gangtok" },
  // Tamil Nadu is not axis-aligned: its western border with Karnataka sits near
  // lat 12.9, so one box would swallow Bengaluru. Modelled as three belts.
  { name: "Tamil Nadu", latMin: 8.07, latMax: 13.56, lonMin: 78.6, lonMax: 80.35, capital: "Chennai" },
  { name: "Tamil Nadu", latMin: 10.5, latMax: 12.9, lonMin: 76.22, lonMax: 78.6, capital: "Chennai" },
  { name: "Tamil Nadu", latMin: 8.07, latMax: 10.5, lonMin: 77.15, lonMax: 78.6, capital: "Chennai" },
  { name: "Telangana", latMin: 15.83, latMax: 19.92, lonMin: 77.24, lonMax: 81.79, capital: "Hyderabad" },
  { name: "Tripura", latMin: 22.94, latMax: 24.58, lonMin: 91.15, lonMax: 92.34, capital: "Agartala" },
  { name: "Uttar Pradesh", latMin: 23.87, latMax: 30.41, lonMin: 77.09, lonMax: 84.63, capital: "Lucknow" },
  { name: "Uttarakhand", latMin: 28.71, latMax: 31.46, lonMin: 77.57, lonMax: 81.03, capital: "Dehradun" },
  { name: "West Bengal", latMin: 21.53, latMax: 27.22, lonMin: 85.82, lonMax: 89.88, capital: "Kolkata" },
  { name: "Andaman & Nicobar Islands", latMin: 6.75, latMax: 13.68, lonMin: 92.2, lonMax: 93.95, capital: "Port Blair" },
  { name: "Chandigarh", latMin: 30.65, latMax: 30.79, lonMin: 76.74, lonMax: 76.85, capital: "Chandigarh" },
  { name: "Dadra & Nagar Haveli and Daman & Diu", latMin: 20.0, latMax: 20.5, lonMin: 72.8, lonMax: 73.25, capital: "Silvassa" },
  { name: "Delhi", latMin: 28.4, latMax: 28.88, lonMin: 76.83, lonMax: 77.35, capital: "New Delhi" },
  { name: "Jammu & Kashmir", latMin: 32.27, latMax: 34.65, lonMin: 73.75, lonMax: 76.3, capital: "Srinagar" },
  { name: "Ladakh", latMin: 32.0, latMax: 35.6, lonMin: 76.0, lonMax: 80.3, capital: "Leh" },
  { name: "Lakshadweep", latMin: 8.0, latMax: 12.4, lonMin: 71.6, lonMax: 74.0, capital: "Kavaratti" },
  { name: "Puducherry", latMin: 11.85, latMax: 12.05, lonMin: 79.75, lonMax: 79.9, capital: "Puducherry" },
];

function boxArea(b: StateBox): number {
  return (b.latMax - b.latMin) * (b.lonMax - b.lonMin);
}

function findState(lat: number, lon: number): StateBox | null {
  let best: StateBox | null = null;
  for (const b of STATE_BOUNDS) {
    if (lat >= b.latMin && lat <= b.latMax && lon >= b.lonMin && lon <= b.lonMax) {
      if (best === null || boxArea(b) < boxArea(best)) best = b;
    }
  }
  return best;
}

function capitalOf(stateName: string): string {
  for (const b of STATE_BOUNDS) if (b.name === stateName) return b.capital;
  return "District Region";
}

function approxKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const dLat = (lat2 - lat1) * 111.0;
  const dLon = (lon2 - lon1) * 111.0 * Math.cos((lat1 * Math.PI) / 180);
  return Math.sqrt(dLat * dLat + dLon * dLon);
}

function normalizeName(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .join(" ");
}

// Longest keys first so a specific facility always wins over a generic one.
const FACILITY_KEYS: string[] = Object.keys(FACILITY_STATE_MAP).sort((a, b) => b.length - a.length);

/**
 * Exact state for a known facility. Matches the whole normalized name first,
 * then the longest registry key contained in the name. This replaces the old
 * substring matching, which resolved "Visakhapatnam" as "Patna" because
 * "patna" is a substring of "visakhapatnam".
 */
function resolveFacilityState(facilityName: string): string | null {
  const key = normalizeName(facilityName);
  if (!key) return null;
  const exact = FACILITY_STATE_MAP[key];
  if (exact) return exact;
  for (const candidate of FACILITY_KEYS) {
    if (candidate.length >= 8 && key.includes(candidate)) {
      return FACILITY_STATE_MAP[candidate];
    }
  }
  return null;
}

const cityStateCache = new Map<string, string>();

function stateOfCity(name: string, lat: number, lon: number): string {
  const cached = cityStateCache.get(name);
  if (cached !== undefined) return cached;
  const state = findState(lat, lon)?.name ?? "";
  cityStateCache.set(name, state);
  return state;
}

/** Nearest city that lies inside `stateName` only, so city and state can never disagree. */
function nearestCityInState(lat: number, lon: number, stateName: string, maxKm: number): string | null {
  let best: { name: string; dist: number } | null = null;
  for (const place of INDIAN_CITIES) {
    const [plon, plat] = place.coordinates;
    if (!Number.isFinite(plat) || !Number.isFinite(plon)) continue;
    if (stateOfCity(place.name, plat, plon) !== stateName) continue;
    const dist = approxKm(lat, lon, plat, plon);
    if (dist <= maxKm && (best === null || dist < best.dist)) best = { name: place.name, dist };
  }
  return best?.name ?? null;
}

/** City named directly in the facility label, accepted only if it agrees with the state. */
function cityFromFacilityName(facilityName: string, stateName: string): string | null {
  const key = normalizeName(facilityName);
  if (!key) return null;
  for (const place of INDIAN_CITIES) {
    const cityKey = normalizeName(place.name);
    if (cityKey.length < 4) continue;
    if (!new RegExp(`(^| )${cityKey}( |$)`).test(key)) continue;
    const [plon, plat] = place.coordinates;
    if (stateOfCity(place.name, plat, plon) === stateName) return place.name;
  }
  return null;
}

/**
 * Resolves a human-readable city and state for an event or raw coordinate.
 *
 * Order of authority:
 *   1. facility registry (exact, generated from the backend registry)
 *   2. city named in the facility label, if consistent with the state
 *   3. nearest city lying inside the resolved state
 *   4. state capital
 */
export function getEventLocation(
  eventOrLat:
    | HotspotEvent
    | { latitude?: number | null; longitude?: number | null; facility_name?: string | null },
  lonOpt?: number
): GeoLocationInfo {
  let lat = Number.NaN;
  let lon = Number.NaN;
  let facilityName = "";

  if (typeof eventOrLat === "number") {
    lat = eventOrLat;
    lon = Number(lonOpt ?? Number.NaN);
  } else if (eventOrLat) {
    lat = Number(eventOrLat.latitude ?? Number.NaN);
    lon = Number(eventOrLat.longitude ?? Number.NaN);
    facilityName = String(eventOrLat.facility_name ?? "");
  }

  const hasCoords =
    Number.isFinite(lat) && Number.isFinite(lon) && !(lat === 0 && lon === 0) && Math.abs(lat) <= 90 && Math.abs(lon) <= 180;

  if (!hasCoords && !facilityName) {
    return { city: "Unknown", state: "Unknown", displayLocation: "Unknown", region: "Unknown", isKnownFacility: false };
  }

  const box = hasCoords ? findState(lat, lon) : null;
  const facilityState = resolveFacilityState(facilityName);
  const stateName = facilityState ?? box?.name ?? "";

  let city = facilityState ? cityFromFacilityName(facilityName, stateName) : null;

  if (!city && hasCoords && stateName) {
    city = nearestCityInState(lat, lon, stateName, 150);
  }
  if (!city && stateName) city = capitalOf(stateName);

  const finalCity = city ?? "District Region";
  const displayLocation = stateName ? `${finalCity}, ${stateName}` : finalCity;

  return {
    city: finalCity,
    state: stateName || "India",
    displayLocation,
    region: stateName || "India",
    isKnownFacility: facilityState !== null,
  };
}
