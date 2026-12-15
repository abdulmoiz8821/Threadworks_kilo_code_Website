// Shared Zod validation schemas — used by API routes (server) and forms
// (client) so the same rules apply on both sides.

import { z } from "zod";
import {
  CITIES,
  GARMENT_VALUES,
  LISTING_STATUSES,
  ORDER_STATUSES,
  REQUEST_STATUSES,
  ROLES,
  UNITS,
} from "./constants";

const phoneRegex = /^(\+92|0)?[0-9]{10}$/;

export const registerSchema = z
  .object({
    role: z.enum(["CUSTOMER", "TAILOR"]),
    fullName: z.string().trim().min(2, "Please enter your full name.").max(80),
    email: z.string().trim().toLowerCase().email("Enter a valid email address."),
    phone: z
      .string()
      .trim()
      .regex(phoneRegex, "Enter a valid Pakistani phone number (e.g. 03001234567).")
      .or(z.literal(""))
      .optional(),
    city: z.string().trim().min(1, "Select your city."),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .max(100)
      .regex(/[A-Za-z]/, "Password must contain a letter.")
      .regex(/[0-9]/, "Password must contain a number."),
    shopName: z.string().trim().min(2, "Enter your shop name.").max(80).optional().or(z.literal("")),
  })
  .refine((v) => v.role !== "TAILOR" || (v.shopName && v.shopName.length >= 2), {
    path: ["shopName"],
    message: "Enter your shop name.",
  });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});

export const recoverSchema = z.object({
  email: z.string().trim().toLowerCase().email("Enter a valid email address."),
});

export const resetSchema = z.object({
  token: z.string().min(10),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .regex(/[A-Za-z]/, "Password must contain a letter.")
    .regex(/[0-9]/, "Password must contain a number."),
});

export const accountSchema = z.object({
  fullName: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid Pakistani phone number.")
    .or(z.literal(""))
    .optional(),
  city: z.string().trim(),
});

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, "Enter your current password."),
    newPassword: z
      .string()
      .min(8, "Password must be at least 8 characters.")
      .regex(/[A-Za-z]/, "Password must contain a letter.")
      .regex(/[0-9]/, "Password must contain a number."),
  })
  .refine((v) => v.currentPassword !== v.newPassword, {
    path: ["newPassword"],
    message: "Choose a different password.",
  });

// ---------- measurements ----------

export const measurementValueSchema = z.object({
  field: z.string().trim().min(1).max(60),
  label: z.string().trim().min(1).max(60),
  value: z.coerce.number().positive("Values must be positive.").max(400),
});

export const measurementSetSchema = z.object({
  name: z.string().trim().min(2, "Give this measurement set a name.").max(60),
  garmentType: z.enum(GARMENT_VALUES as unknown as [string, ...string[]]),
  unit: z.enum(["INCHES", "CENTIMETERS"]),
  fitPreferences: z.string().trim().max(300).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  values: z.array(measurementValueSchema).min(1, "Enter at least one measurement."),
});

// ---------- sharing ----------

export const createShareSchema = z.object({
  setId: z.string().min(1),
  tailorProfileId: z.string().min(1).optional().or(z.literal("")),
  expiresInDays: z.coerce
    .number()
    .int()
    .min(1, "Minimum 1 day.")
    .max(30, "Maximum 30 days."),
});

export const redeemShareSchema = z.object({
  token: z.string().trim().min(10, "This share link is invalid."),
});

// ---------- tailor-side customers ----------

export const customerSchema = z.object({
  name: z.string().trim().min(2, "Enter the customer's name.").max(80),
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid Pakistani phone number.")
    .or(z.literal("")),
  email: z.string().trim().toLowerCase().email("Enter a valid email.").optional().or(z.literal("")),
  city: z.string().trim().optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
});

export const customerMeasurementSchema = z.object({
  name: z.string().trim().min(2, "Name this measurement record.").max(60),
  garmentType: z.enum(GARMENT_VALUES as unknown as [string, ...string[]]),
  unit: z.enum(["INCHES", "CENTIMETERS"]),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  values: z.array(measurementValueSchema).min(1, "Enter at least one measurement."),
});

// ---------- booking requests ----------

export const bookingRequestSchema = z.object({
  tailorProfileId: z.string().min(1, "Missing tailor."),
  serviceId: z.string().optional().or(z.literal("")),
  garmentType: z.enum(GARMENT_VALUES as unknown as [string, ...string[]]),
  message: z.string().trim().max(500).optional().or(z.literal("")),
  preferredDate: z.string().optional().or(z.literal("")),
});

export const requestRespondSchema = z.object({
  action: z.enum(["ACCEPT", "DECLINE"]),
  responseNote: z.string().trim().max(300).optional().or(z.literal("")),
});

// ---------- orders ----------

export const orderItemSchema = z.object({
  description: z.string().trim().min(2, "Describe the garment or service.").max(120),
  garmentType: z.enum(GARMENT_VALUES as unknown as [string, ...string[]]).optional().or(z.literal("")),
  price: z.coerce.number().min(0, "Price cannot be negative.").max(10_000_000),
  quantity: z.coerce.number().int().min(1).max(99).default(1),
});

export const createOrderSchema = z.object({
  bookingRequestId: z.string().optional().or(z.literal("")),
  customerUserId: z.string().optional().or(z.literal("")),
  customerRecordId: z.string().optional().or(z.literal("")),
  dueDate: z.string().optional().or(z.literal("")),
  deliveryMethod: z.enum(["PICKUP", "DELIVERY"]),
  deliveryAddress: z.string().trim().max(300).optional().or(z.literal("")),
  notes: z.string().trim().max(500).optional().or(z.literal("")),
  measurementSetId: z.string().optional().or(z.literal("")),
  customerMeasurementId: z.string().optional().or(z.literal("")),
  items: z.array(orderItemSchema).min(1, "Add at least one garment or service."),
});

export const orderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES as unknown as [string, ...string[]]),
  note: z.string().trim().max(300).optional().or(z.literal("")),
});

// ---------- store / listing ----------

const optionalNumber = z.coerce.number().optional().or(z.literal(""));

export const storeSchema = z.object({
  shopName: z.string().trim().min(2, "Enter your shop name.").max(80),
  tagline: z.string().trim().max(120).optional().or(z.literal("")),
  description: z.string().trim().max(1500).optional().or(z.literal("")),
  addressLine: z.string().trim().max(200).optional().or(z.literal("")),
  area: z.string().trim().max(80).optional().or(z.literal("")),
  city: z.string().trim().max(80).optional().or(z.literal("")),
  latitude: optionalNumber,
  longitude: optionalNumber,
  phone: z
    .string()
    .trim()
    .regex(phoneRegex, "Enter a valid Pakistani phone number.")
    .or(z.literal("")),
  coverImage: z.string().max(300).optional().or(z.literal("")),
});

export const serviceSchema = z.object({
  garment: z.enum(GARMENT_VALUES as unknown as [string, ...string[]]),
  name: z.string().trim().min(2, "Name this service.").max(80),
  description: z.string().trim().max(300).optional().or(z.literal("")),
  priceFrom: z.coerce.number().min(0).max(10_000_000).optional().or(z.literal("")),
  priceTo: z.coerce.number().min(0).max(10_000_000).optional().or(z.literal("")),
  isActive: z.boolean().default(true),
});

export const photoSchema = z.object({
  url: z.string().trim().min(1).max(400),
  caption: z.string().trim().max(120).optional().or(z.literal("")),
});

// ---------- reviews ----------

export const reviewSchema = z.object({
  orderId: z.string().min(1),
  rating: z.coerce.number().int().min(1, "Choose a rating.").max(5),
  comment: z.string().trim().max(1000).optional().or(z.literal("")),
});

export const reportSchema = z.object({
  reviewId: z.string().optional().or(z.literal("")),
  reportedUserId: z.string().optional().or(z.literal("")),
  reason: z.string().trim().min(3, "Tell us what is wrong.").max(200),
  details: z.string().trim().max(1000).optional().or(z.literal("")),
});

// ---------- admin ----------

export const listingDecisionSchema = z.object({
  action: z.enum(["APPROVE", "REJECT", "SUSPEND", "REINSTATE"]),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

export const userStatusSchema = z.object({
  action: z.enum(["SUSPEND", "ACTIVATE"]),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

export const reviewModerationSchema = z.object({
  action: z.enum(["HIDE", "SHOW", "DELETE"]),
  reason: z.string().trim().max(500).optional().or(z.literal("")),
});

export const reportResolveSchema = z.object({
  action: z.enum(["RESOLVE", "DISMISS"]),
  resolutionNote: z.string().trim().max(500).optional().or(z.literal("")),
});

// Re-export common guards for API routes.
export { CITIES, ROLES, REQUEST_STATUSES, LISTING_STATUSES };
