import { MeasurementUnit } from '../types/home';

export const METERS_TO_INCHES = 39.37007874015748; // exact: 1 / 0.0254
export const METERS_TO_FEET = 3.280839895013123;   // exact: 1 / 0.3048

export function getUnitFactor(unit: MeasurementUnit): number {
  if (unit === 'in') return METERS_TO_INCHES;
  if (unit === 'ft') return METERS_TO_FEET;
  return 1;
}

export function fromMeters(meters: number, unit: MeasurementUnit): number {
  return meters * getUnitFactor(unit);
}

export function toMeters(value: number, unit: MeasurementUnit): number {
  return value / getUnitFactor(unit);
}

export function getUnitName(unit: MeasurementUnit): string {
  if (unit === 'in') return 'Inch';
  if (unit === 'ft') return 'Feet';
  return 'Meter';
}

export function formatLength(
  meters: number,
  unit: MeasurementUnit,
  decimals?: number
): string {
  const val = fromMeters(meters, unit);
  const dec = decimals ?? (unit === 'in' ? 1 : 2);
  return `${val.toFixed(dec)} ${unit}`;
}

export function formatCompactLength(meters: number, unit: MeasurementUnit): string {
  const val = fromMeters(meters, unit);
  if (unit === 'in') return `${val.toFixed(1)}"`;
  if (unit === 'ft') return `${val.toFixed(1)}ft`;
  return `${val.toFixed(2)}m`;
}

export function formatArea(sqMeters: number, unit: MeasurementUnit): string {
  if (unit === 'in') {
    const sqIn = sqMeters * METERS_TO_INCHES * METERS_TO_INCHES;
    return `${Math.round(sqIn).toLocaleString()} in²`;
  }
  if (unit === 'ft') {
    const sqFt = sqMeters * METERS_TO_FEET * METERS_TO_FEET;
    return `${sqFt.toFixed(0)} ft²`;
  }
  return `${sqMeters.toFixed(1)} m²`;
}

export function formatCompactArea(sqMeters: number, unit: MeasurementUnit): string {
  if (unit === 'in') {
    const sqIn = sqMeters * METERS_TO_INCHES * METERS_TO_INCHES;
    return `${Math.round(sqIn)}in²`;
  }
  if (unit === 'ft') {
    const sqFt = sqMeters * METERS_TO_FEET * METERS_TO_FEET;
    return `${sqFt.toFixed(0)}ft²`;
  }
  return `${sqMeters.toFixed(1)}m²`;
}

export function getDisplayStep(meterStep: number, unit: MeasurementUnit): number {
  if (unit === 'in') {
    if (meterStep >= 0.25) return 5;
    if (meterStep >= 0.1) return 1;
    if (meterStep >= 0.05) return 0.5;
    return 0.25;
  }
  if (unit === 'ft') {
    if (meterStep >= 0.25) return 0.5;
    if (meterStep >= 0.1) return 0.25;
    if (meterStep >= 0.05) return 0.1;
    return 0.05;
  }
  return meterStep;
}
