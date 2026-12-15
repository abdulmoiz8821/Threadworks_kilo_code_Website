// ThreadWorks domain constants.
// SQLite stores status fields as strings; these value sets are the single
// source of truth, enforced again by Zod schemas in validation.ts.

export const CITIES = [
  "Peshawar",
  "Islamabad",
  "Rawalpindi",
  "Lahore",
  "Karachi",
  "Faisalabad",
] as const;

export type CityName = (typeof CITIES)[number];

export const CITY_COORDS: Record<string, { lat: number; lng: number }> = {
  Peshawar: { lat: 34.0151, lng: 71.5249 },
  Islamabad: { lat: 33.6844, lng: 73.0479 },
  Rawalpindi: { lat: 33.5651, lng: 73.0169 },
  Lahore: { lat: 31.5204, lng: 74.3587 },
  Karachi: { lat: 24.8607, lng: 67.0011 },
  Faisalabad: { lat: 31.4187, lng: 73.0791 },
};

// ---------- garments & measurement templates ----------

export interface GarmentField {
  field: string;
  label: string;
}

export interface GarmentDef {
  value: string;
  label: string;
  fields: GarmentField[];
}

export const GARMENTS: GarmentDef[] = [
  {
    value: "SHALWAR_KAMEEZ",
    label: "Shalwar Kameez (Men)",
    fields: [
      { field: "neck", label: "Collar / Neck" },
      { field: "shoulder", label: "Shoulder" },
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "hip", label: "Hip / Seat" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "wrist", label: "Cuff / Wrist" },
      { field: "kameez_length", label: "Kameez Length" },
      { field: "shalwar_length", label: "Shalwar Length" },
      { field: "bottom", label: "Trouser Bottom (Paancha)" },
    ],
  },
  {
    value: "KURTA",
    label: "Kurta",
    fields: [
      { field: "neck", label: "Collar / Neck" },
      { field: "shoulder", label: "Shoulder" },
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "wrist", label: "Cuff / Wrist" },
      { field: "kurta_length", label: "Kurta Length" },
    ],
  },
  {
    value: "TROUSER",
    label: "Trouser",
    fields: [
      { field: "waist", label: "Waist" },
      { field: "hip", label: "Hip / Seat" },
      { field: "thigh", label: "Thigh" },
      { field: "knee", label: "Knee" },
      { field: "ankle", label: "Ankle / Leg Opening" },
      { field: "inseam", label: "Inside Length" },
      { field: "outer_length", label: "Outer Length" },
    ],
  },
  {
    value: "WAISTCOAT",
    label: "Waistcoat",
    fields: [
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "neck", label: "Neck" },
      { field: "shoulder", label: "Shoulder" },
      { field: "front_length", label: "Front Length" },
    ],
  },
  {
    value: "SHERWANI",
    label: "Sherwani",
    fields: [
      { field: "neck", label: "Collar / Neck" },
      { field: "shoulder", label: "Shoulder" },
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "wrist", label: "Cuff / Wrist" },
      { field: "sherwani_length", label: "Sherwani Length" },
    ],
  },
  {
    value: "SHIRT",
    label: "Shirt",
    fields: [
      { field: "neck", label: "Collar / Neck" },
      { field: "shoulder", label: "Shoulder" },
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "wrist", label: "Cuff / Wrist" },
      { field: "shirt_length", label: "Shirt Length" },
    ],
  },
  {
    value: "SUIT",
    label: "Suit (2-Piece)",
    fields: [
      { field: "neck", label: "Collar / Neck" },
      { field: "shoulder", label: "Shoulder" },
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "jacket_length", label: "Jacket Length" },
      { field: "trouser_waist", label: "Trouser Waist" },
      { field: "inseam", label: "Inside Length" },
    ],
  },
  {
    value: "BRIDAL",
    label: "Bridal Dress",
    fields: [
      { field: "chest", label: "Bust" },
      { field: "waist", label: "Waist" },
      { field: "hip", label: "Hip" },
      { field: "shoulder", label: "Shoulder" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "dress_length", label: "Dress Length" },
    ],
  },
  {
    value: "PARTY_WEAR",
    label: "Party Wear / Lehenga",
    fields: [
      { field: "chest", label: "Bust" },
      { field: "waist", label: "Waist" },
      { field: "hip", label: "Hip" },
      { field: "shoulder", label: "Shoulder" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "lehenga_length", label: "Lehenga Length" },
    ],
  },
  {
    value: "ABAYA",
    label: "Abaya",
    fields: [
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "hip", label: "Hip" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "abaya_length", label: "Abaya Length" },
    ],
  },
  {
    value: "COAT",
    label: "Coat / Blazer",
    fields: [
      { field: "neck", label: "Collar / Neck" },
      { field: "shoulder", label: "Shoulder" },
      { field: "chest", label: "Chest" },
      { field: "waist", label: "Waist" },
      { field: "sleeve", label: "Sleeve Length" },
      { field: "coat_length", label: "Coat Length" },
    ],
  },
  {
    value: "OTHER",
    label: "Other",
    fields: [{ field: "custom", label: "Measurement" }],
  },
];

export const GARMENT_VALUES = GARMENTS.map((g) => g.value);

export function garmentLabel(value: string): string {
  return GARMENTS.find((g) => g.value === value)?.label ?? value;
}

export function garmentFields(value: string): GarmentField[] {
  return GARMENTS.find((g) => g.value === value)?.fields ?? [];
}

// ---------- statuses ----------

export const LISTING_STATUSES = ["PENDING", "APPROVED", "REJECTED", "SUSPENDED"] as const;

export const LISTING_STATUS_META: Record<
  string,
  { label: string; tone: "gold" | "green" | "red" | "gray" }
> = {
  PENDING: { label: "Pending review", tone: "gold" },
  APPROVED: { label: "Approved", tone: "green" },
  REJECTED: { label: "Rejected", tone: "red" },
  SUSPENDED: { label: "Suspended", tone: "red" },
};

export const REQUEST_STATUSES = ["PENDING", "ACCEPTED", "DECLINED", "CANCELLED"] as const;

export const REQUEST_STATUS_META: Record<
  string,
  { label: string; tone: "gold" | "green" | "red" | "gray" }
> = {
  PENDING: { label: "Awaiting response", tone: "gold" },
  ACCEPTED: { label: "Accepted", tone: "green" },
  DECLINED: { label: "Declined", tone: "red" },
  CANCELLED: { label: "Cancelled", tone: "gray" },
};

export const ORDER_STATUSES = ["IN_PROGRESS", "READY", "COMPLETED", "CANCELLED"] as const;

export const ORDER_STATUS_META: Record<
  string,
  { label: string; tone: "gold" | "green" | "red" | "gray" | "blue" }
> = {
  IN_PROGRESS: { label: "In progress", tone: "gold" },
  READY: { label: "Ready", tone: "blue" },
  COMPLETED: { label: "Completed", tone: "green" },
  CANCELLED: { label: "Cancelled", tone: "gray" },
};

// Allowed order status transitions (tailor side).
export const ORDER_TRANSITIONS: Record<string, string[]> = {
  IN_PROGRESS: ["READY", "CANCELLED"],
  READY: ["COMPLETED", "CANCELLED"],
  COMPLETED: [],
  CANCELLED: [],
};

export const UNITS = ["INCHES", "CENTIMETERS"] as const;

export const UNIT_LABEL: Record<string, string> = {
  INCHES: "inches",
  CENTIMETERS: "cm",
};

export const ROLES = ["CUSTOMER", "TAILOR", "ADMIN"] as const;

// ---------- share tokens ----------

export const SHARE_EXPIRY_OPTIONS = [1, 3, 7, 30] as const; // days
export const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB
export const ALLOWED_UPLOAD_TYPES = ["image/jpeg", "image/png", "image/webp"];

// ---------- pagination ----------

export const DEFAULT_PAGE_SIZE = 10;
