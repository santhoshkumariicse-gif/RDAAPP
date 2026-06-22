import { z } from "zod";

export const registerSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(8).max(128),
    fullName: z.string().min(2).max(255),
    phone: z.string().optional(),
    role: z.enum(["driver", "owner"]),
    licenseNumber: z.string().optional(),
    vehicleType: z.string().optional(),
    companyName: z.string().optional(),
  }),
});

export const loginSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(1),
  }),
});

export const refreshSchema = z.object({
  body: z.object({ refreshToken: z.string().min(1) }),
});

export const createLoadSchema = z.object({
  body: z.object({
    title: z.string().min(3),
    description: z.string().optional(),
    cargoType: z.string().min(1),
    weightKg: z.number().positive().optional(),
    rateAmount: z.number().positive(),
    currency: z.string().length(3).optional(),
    pickupAddress: z.string().min(3),
    dropoffAddress: z.string().min(3),
    pickupLat: z.number(),
    pickupLng: z.number(),
    dropoffLat: z.number(),
    dropoffLng: z.number(),
    pickupAt: z.string().datetime().optional(),
    publish: z.boolean().optional(),
    searchRadiusKm: z.number().int().positive().max(500).optional(),
  }),
});

export const offerSchema = z.object({
  body: z.object({
    proposedRate: z.number().positive().optional(),
    message: z.string().max(500).optional(),
  }),
});

export const locationSchema = z.object({
  body: z.object({
    lat: z.number(),
    lng: z.number(),
    latitude: z.number().optional(),
    longitude: z.number().optional(),
    heading: z.number().optional(),
    speedKmh: z.number().optional(),
    isAvailable: z.boolean().optional(),
  }),
});

export const paymentSchema = z.object({
  body: z.object({
    dispatchId: z.string().uuid(),
    amount: z.number().positive(),
    currency: z.string().length(3).optional(),
  }),
});

export const webhookSchema = z.object({
  body: z.object({
    paymentId: z.string().uuid(),
    status: z.enum(["AUTHORIZED", "CAPTURED", "FAILED", "REFUNDED"]),
    providerRef: z.string().optional(),
  }),
});

export const deviceSchema = z.object({
  body: z.object({
    fcmToken: z.string().min(10),
    platform: z.enum(["android", "ios", "web"]),
  }),
});

export const statusSchema = z.object({
  body: z.object({ status: z.enum(["active", "suspended"]) }),
});

export const uploadSchema = z.object({
  body: z.object({ imageBase64: z.string().min(20) }),
});
