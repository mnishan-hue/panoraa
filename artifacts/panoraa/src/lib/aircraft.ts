export interface Aircraft {
  hex: string;
  flight?: string;
  lat?: number;
  lon?: number;
  altBaro?: number | null;
  altGeom?: number | null;
  gs?: number;
  track?: number;
  baroRate?: number | null;
  squawk?: string;
  category?: string;
  onGround?: boolean;
  registration?: string;
  typeCode?: string;
  seen?: number;
  rssi?: number;
  typeName?: string;
  airline?: string;
  origin?: string;
  destination?: string;
  originName?: string;
  destName?: string;
  originLat?: number;
  originLon?: number;
  destLat?: number;
  destLon?: number;
  ts?: number;
}
