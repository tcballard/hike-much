// Compass utility functions for better accuracy and calculations

export interface MagnetometerData {
  x: number;
  y: number;
  z: number;
}

export interface CompassCalibration {
  offsetX: number;
  offsetY: number;
  scaleX: number;
  scaleY: number;
}

/**
 * Calculate magnetic heading with proper corrections
 */
export const calculateMagneticHeading = (
  data: MagnetometerData,
  calibration?: CompassCalibration
): number => {
  let { x, y } = data;

  // Apply calibration if available
  if (calibration) {
    x = (x - calibration.offsetX) * calibration.scaleX;
    y = (y - calibration.offsetY) * calibration.scaleY;
  }

  // Calculate angle in radians
  let heading = Math.atan2(y, x);
  
  // Convert to degrees
  heading = heading * (180 / Math.PI);
  
  // Normalize to 0-360 degrees
  // Note: We use (450 - angle) to convert from mathematical angle to compass bearing
  // Mathematical: 0° = East, 90° = North
  // Compass: 0° = North, 90° = East
  heading = (450 - heading) % 360;
  
  return heading;
};

/**
 * Get magnetic declination for a given location
 * This is a simplified calculation - in production you'd use a proper magnetic model
 */
export const getMagneticDeclination = (latitude: number, longitude: number): number => {
  // Simplified magnetic declination calculation
  // This is very approximate - real applications should use NOAA's magnetic model
  
  // Example declinations for some major cities (in degrees):
  // New York: -13°, London: 0°, Tokyo: -7°, Sydney: +12°
  
  // Very rough approximation based on longitude
  const declination = Math.sin((longitude * Math.PI) / 180) * 15;
  
  return Math.max(-30, Math.min(30, declination));
};

/**
 * Convert magnetic heading to true heading using declination
 */
export const magneticToTrue = (magneticHeading: number, declination: number): number => {
  let trueHeading = magneticHeading + declination;
  
  // Normalize to 0-360 degrees
  if (trueHeading < 0) trueHeading += 360;
  if (trueHeading >= 360) trueHeading -= 360;
  
  return trueHeading;
};

/**
 * Smooth compass readings using a circular moving average
 */
export class CompassSmoother {
  private history: number[] = [];
  private maxHistory: number;

  constructor(maxHistory: number = 5) {
    this.maxHistory = maxHistory;
  }

  smooth(newHeading: number): number {
    this.history.push(newHeading);
    
    if (this.history.length > this.maxHistory) {
      this.history.shift();
    }

    // Calculate circular average
    let sinSum = 0;
    let cosSum = 0;
    
    this.history.forEach(angle => {
      sinSum += Math.sin(angle * Math.PI / 180);
      cosSum += Math.cos(angle * Math.PI / 180);
    });

    const avgAngle = Math.atan2(
      sinSum / this.history.length, 
      cosSum / this.history.length
    ) * 180 / Math.PI;

    return (avgAngle + 360) % 360;
  }

  reset(): void {
    this.history = [];
  }
}

/**
 * Assess compass accuracy based on magnetic field strength
 */
export const assessAccuracy = (magneticFieldStrength: number): 'low' | 'medium' | 'high' => {
  // Earth's magnetic field is typically 25-65 microtesla
  // Values outside this range may indicate interference
  
  if (magneticFieldStrength < 20 || magneticFieldStrength > 80) {
    return 'low';
  } else if (magneticFieldStrength < 30 || magneticFieldStrength > 70) {
    return 'medium';
  } else {
    return 'high';
  }
};

/**
 * Get direction text from heading
 */
export const getDirectionText = (heading: number): string => {
  const directions = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  const index = Math.round(heading / 22.5) % 16;
  return directions[index];
};

/**
 * Get simple cardinal direction (N, E, S, W, NE, etc.)
 */
export const getCardinalDirection = (heading: number): string => {
  const directions = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const index = Math.round(heading / 45) % 8;
  return directions[index];
};