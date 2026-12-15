#!/usr/bin/env node
// ThreadWorks seed — builds a realistic demo marketplace.
// Idempotent: wipes all tables first, then inserts fresh data.
import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { randomBytes, createHash } from "node:crypto";
import { execSync } from "node:child_process";

const prisma = new PrismaClient();
const sha256 = (s) => createHash("sha256").update(s).digest("hex");

const PW_TAILOR = "Tailor#2026";
const PW_CUSTOMER = "Customer#2026";
const PW_ADMIN = "Admin#2026";

function daysFromNow(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000);
}

async function wipe() {
  const order = [
    "report", "adminAction", "notification", "review", "orderStatusHistory",
    "orderMeasurementSnapshot", "orderItem", "order", "bookingRequest",
    "customerMeasurement", "customer", "measurementShare", "measurementValue",
    "measurementSet", "tailorPhoto", "tailorService", "tailorProfile",
    "passwordResetToken", "session", "user",
  ];
  for (const t of order) await prisma[t].deleteMany();
}

async function main() {
  // Fresh clone convenience: make sure the SQLite schema exists before seeding.
  execSync("npx prisma db push --skip-generate", { stdio: "inherit" });

  await wipe();
  console.log("Cleared database.");

  const passwordTailor = await bcrypt.hash(PW_TAILOR, 10);
  const passwordCustomer = await bcrypt.hash(PW_CUSTOMER, 10);
  const passwordAdmin = await bcrypt.hash(PW_ADMIN, 10);

  // ---------- users ----------
  const admin = await prisma.user.create({
    data: {
      email: "admin@threadworks.pk", fullName: "ThreadWorks Admin",
      passwordHash: passwordAdmin, role: "ADMIN", city: "Peshawar",
      phone: "03001234501",
    },
  });

  const customerA = await prisma.user.create({
    data: {
      email: "ayesha.khan@example.com", fullName: "Ayesha Khan",
      passwordHash: passwordCustomer, role: "CUSTOMER", city: "Peshawar",
      phone: "03011234567",
    },
  });
  const customerB = await prisma.user.create({
    data: {
      email: "bilal.ahmed@example.com", fullName: "Bilal Ahmed",
      passwordHash: passwordCustomer, role: "CUSTOMER", city: "Peshawar",
      phone: "03021234567",
    },
  });
  const customerC = await prisma.user.create({
    data: {
      email: "sana.malik@example.com", fullName: "Sana Malik",
      passwordHash: passwordCustomer, role: "CUSTOMER", city: "Lahore",
      phone: "03031234567",
    },
  });

  // ---------- tailor profiles ----------
  const tailorDefs = [
    {
      email: "zaman@threadworks.pk", name: "Zaman Ullah", shopName: "Zaman Tailoring House",
      slug: "zaman-tailoring-house", status: "APPROVED",
      tagline: "Three generations of bespoke menswear in the heart of Peshawar",
      description:
        "Zaman Tailoring House has been cutting shalwar kameez and formal wear since 1968. Every garment is measured, cut and finished in-house. Known for hand-finished collars and precise falls. Bring your measurements or book a fitting at the shop — we keep a private record for every customer.",
      city: "Peshawar", area: "Qissa Khwani Bazaar", address: "Shop 14, Rampura Gate, Qissa Khwani Bazaar",
      phone: "03001112233", lat: 34.0082, lng: 71.5737,
      cover: "/img/covers/zaman-tailoring-house.svg",
      services: [
        { garment: "SHALWAR_KAMEEZ", name: "Men's shalwar kameez (stitched)", description: "Full stitched suit with hand-finished collar. Fabric billed separately if sourced from us.", priceFrom: 3500, priceTo: 6500 },
        { garment: "SHERWANI", name: "Wedding sherwani", description: "Custom sherwani with embroidery coordination. Includes two fittings.", priceFrom: 18000, priceTo: 45000 },
        { garment: "SUIT", name: "Two-piece suit", description: "Fused or half-canvas construction, single fitting included.", priceFrom: 9000, priceTo: 16000 },
        { garment: "WAISTCOAT", name: "Waistcoat", description: "Formal and casual waistcoats.", priceFrom: 3000, priceTo: 5500 },
      ],
      photos: [1, 2, 3, 4].map((n) => ({ url: `/img/portfolio/zaman-tailoring-house-${n}.svg`, caption: ["Winter collection", "Wedding sherwani", "Formal suit", "Studio corner"][n - 1] })),
    },
    {
      email: "khyber@threadworks.pk", name: "Fazal Karim", shopName: "Khyber Stitch Craft",
      slug: "khyber-stitch-craft", status: "APPROVED",
      tagline: "Everyday kurtas and trousers, finished on time",
      description:
        "A busy family workshop near University Road specialising in daily-wear kurtas, trousers and school uniforms. Same-week delivery on most orders. Bulk orders for offices and events accepted.",
      city: "Peshawar", area: "University Road", address: "Shop 3, Barkat Market, University Road",
      phone: "03004445566", lat: 34.0196, lng: 71.4849,
      cover: "/img/covers/khyber-stitch-craft.svg",
      services: [
        { garment: "KURTA", name: "Men's kurta", description: "Daily-wear kurta, band or polo collar.", priceFrom: 1800, priceTo: 3200 },
        { garment: "TROUSER", name: "Trouser (shalwar or straight)", description: "Stitched to your measurements with choice of bottom.", priceFrom: 1200, priceTo: 2200 },
        { garment: "SHALWAR_KAMEEZ", name: "Shalwar kameez (basic)", description: "Simple machine-finished suit.", priceFrom: 2500, priceTo: 4000 },
      ],
      photos: [1, 2, 3, 4].map((n) => ({ url: `/img/portfolio/khyber-stitch-craft-${n}.svg`, caption: null })),
    },
    {
      email: "mahar@threadworks.pk", name: "Rukhsana Mahar", shopName: "Mahar Fabrics & Tailoring",
      slug: "mahar-fabrics-tailoring", status: "APPROVED",
      tagline: "Bridal and party wear, stitched with patience",
      description:
        "Ladies-first tailoring studio in Sadar Bazaar. Bridal lehengas, party wear and abayas. We work appointment-only so every bride gets proper attention. Fabric sourcing available on request.",
      city: "Peshawar", area: "Sadar Bazaar", address: "First floor, Kashmir Point Plaza, The Mall",
      phone: "03017778899", lat: 34.0156, lng: 71.5495,
      cover: "/img/covers/mahar-fabrics-tailoring.svg",
      services: [
        { garment: "BRIDAL", name: "Bridal dress", description: "Full bridal ensemble with three fittings.", priceFrom: 35000, priceTo: 120000 },
        { garment: "PARTY_WEAR", name: "Party wear / lehenga", description: "Mehndi, walima and event wear.", priceFrom: 12000, priceTo: 30000 },
        { garment: "ABAYA", name: "Abaya", description: "Simple and embroidered abayas.", priceFrom: 3500, priceTo: 9000 },
      ],
      photos: [1, 2, 3, 4].map((n) => ({ url: `/img/portfolio/mahar-fabrics-tailoring-${n}.svg`, caption: null })),
    },
    {
      email: "qissa@threadworks.pk", name: "Ihsanullah Khan", shopName: "Qissa Khwani Bespoke",
      slug: "qissa-khwani-bespoke", status: "APPROVED",
      tagline: "Sherwani and formal wear for the big days",
      description:
        "Small formal-wear studio specialising in sherwanis, waistcoats and coats. Book a week ahead for fittings during wedding season.",
      city: "Peshawar", area: "Qissa Khwani", address: "Mohallah Sabz Ali Khan, near CBo cinema",
      phone: "03019990011", lat: 34.0091, lng: 71.5688,
      cover: "/img/covers/qissa-khwani-bespoke.svg",
      services: [
        { garment: "SHERWANI", name: "Sherwani (semi-formal)", description: "Ready-pattern sherwani with personal measurements.", priceFrom: 15000, priceTo: 35000 },
        { garment: "COAT", name: "Coat / blazer", description: "Two-button and three-piece blazers.", priceFrom: 8500, priceTo: 14000 },
      ],
      photos: [1, 2, 3, 4].map((n) => ({ url: `/img/portfolio/qissa-khwani-bespoke-${n}.svg`, caption: null })),
    },
    {
      email: "lahorecraft@threadworks.pk", name: "Hafiz Adeel", shopName: "Lahore Craft Atelier",
      slug: "lahore-craft-atelier", status: "APPROVED",
      tagline: "Suits and shirts with a tailoring-house finish",
      description:
        "Gulberg atelier focused on office and formal wear. Half-canvas suits, made-measure shirts, trouser repairs.",
      city: "Lahore", area: "Gulberg III", address: "17-C, Main Boulevard, Gulberg III",
      phone: "03212223344", lat: 31.5218, lng: 74.3476,
      cover: "/img/covers/lahore-craft-atelier.svg",
      services: [
        { garment: "SUIT", name: "Two / three-piece suit", description: "Half-canvas construction.", priceFrom: 14000, priceTo: 28000 },
        { garment: "SHIRT", name: "Made-measure shirt", description: "Collar and cuff of your choice.", priceFrom: 2800, priceTo: 4500 },
      ],
      photos: [1, 2, 3, 4].map((n) => ({ url: `/img/portfolio/lahore-craft-atelier-${n}.svg`, caption: null })),
    },
    {
      email: "isb@threadworks.pk", name: "Yasir Mehmood", shopName: "Islamabad Bespoke Co.",
      slug: "islamabad-bespoke-co", status: "APPROVED",
      tagline: "Quiet tailoring, sharp results",
      description:
        "F-7 studio for formal coats, suits and waistcoats. Appointment recommended.",
      city: "Islamabad", area: "F-7 Markaz", address: "Unit 6, Super Market, F-7 Markaz",
      phone: "03332223355", lat: 33.7257, lng: 73.0609,
      cover: "/img/covers/islamabad-bespoke-co.svg",
      services: [
        { garment: "COAT", name: "Formal coat", description: "Blazers and overcoats.", priceFrom: 10000, priceTo: 18000 },
        { garment: "WAISTCOAT", name: "Waistcoat", description: "Formal waistcoats with back-belt.", priceFrom: 3500, priceTo: 6000 },
      ],
      photos: [1, 2, 3, 4].map((n) => ({ url: `/img/portfolio/islamabad-bespoke-co-${n}.svg`, caption: null })),
    },
    {
      email: "karachi@threadworks.pk", name: "Naeem Siddiqui", shopName: "Karachi Classic Tailors",
      slug: "karachi-classic-tailors", status: "APPROVED",
      tagline: "Everyday tailoring in Clifton since 1994",
      description: "Shirts, trousers and shalwar kameez for the whole family. Express service available.",
      city: "Karachi", area: "Clifton", address: "Shop 22, By The Way Mall, Khayaban-e-Shahbaz",
      phone: "03441112288", lat: 24.8139, lng: 67.0366,
      cover: "/img/covers/karachi-classic-tailors.svg",
      services: [
        { garment: "SHIRT", name: "Shirt", description: "Cotton and wash-and-wear.", priceFrom: 1800, priceTo: 3000 },
        { garment: "SHALWAR_KAMEEZ", name: "Shalwar kameez", description: "Men's and boys' suits.", priceFrom: 2200, priceTo: 3800 },
      ],
      photos: [1, 2, 3, 4].map((n) => ({ url: `/img/portfolio/karachi-classic-tailors-${n}.svg`, caption: null })),
    },
    {
      email: "saddar@threadworks.pk", name: "Tariq Habib", shopName: "Saddar Gentleman's Wear",
      slug: "saddar-gentlemans-wear", status: "PENDING",
      tagline: "New listing, awaiting admin review",
      description: "Menswear tailoring shop in Saddar, Peshawar. Listing submitted for approval.",
      city: "Peshawar", area: "Saddar", address: "Shop 8, spinners plaza, Saddar",
      phone: "03115556677", lat: 34.0166, lng: 71.5404,
      cover: "/img/covers/saddar-gentlemans-wear.svg",
      services: [{ garment: "SHALWAR_KAMEEZ", name: "Shalwar kameez", description: "Classic men's suits.", priceFrom: 2800, priceTo: 5000 }],
      photos: [],
    },
    {
      email: "modeltown@threadworks.pk", name: "Waqar Anis", shopName: "Model Town Menswear",
      slug: "model-town-menswear", status: "SUSPENDED",
      tagline: "Listing suspended pending address verification",
      description: "Temporarily suspended by platform administration.",
      city: "Lahore", area: "Model Town", address: "Shop 4, Model Town link road",
      phone: "03218889900", lat: 31.4676, lng: 74.3112,
      cover: "/img/covers/model-town-menswear.svg",
      services: [],
      photos: [],
    },
  ];

  const tailors = {};
  for (const t of tailorDefs) {
    const u = await prisma.user.create({
      data: {
        email: t.email, fullName: t.name, passwordHash: passwordTailor,
        role: "TAILOR", city: t.city, phone: t.phone,
        tailorProfile: {
          create: {
            shopName: t.shopName, slug: t.slug, tagline: t.tagline,
            description: t.description, city: t.city, area: t.area,
            addressLine: t.address, phone: t.phone, coverImage: t.cover,
            latitude: t.lat, longitude: t.lng, status: t.status,
            approvedAt: t.status === "APPROVED" ? daysFromNow(-60) : null,
            services: { create: t.services.map((s) => ({ ...s })) },
            photos: { create: t.photos.map((ph, i) => ({ url: ph.url, caption: ph.caption ?? undefined, sortOrder: i })) },
          },
        },
      },
      include: { tailorProfile: { include: { services: true } } },
    });
    tailors[t.slug] = { user: u, profile: u.tailorProfile, services: u.tailorProfile.services };
  }

  // ---------- measurement sets (versioned) ----------
  const mkValues = (defs) => defs.map(([field, label, value]) => ({ field, label, value }));

  // Customer A: shalwar kameez v2 (two versions)
  const skGroupId = randomBytes(12).toString("hex");
  const skV1 = await prisma.measurementSet.create({
    data: {
      groupId: skGroupId, ownerId: customerA.id, name: "Shalwar Kameez",
      garmentType: "SHALWAR_KAMEEZ", unit: "INCHES", version: 1,
      notes: "Prefer slightly longer sleeves.", isArchived: true,
      values: { create: mkValues([
        ["neck", "Collar / Neck", 15.5], ["shoulder", "Shoulder", 17],
        ["chest", "Chest", 38], ["waist", "Waist", 34], ["hip", "Hip / Seat", 39],
        ["sleeve", "Sleeve Length", 24], ["wrist", "Cuff / Wrist", 9.5],
        ["kameez_length", "Kameez Length", 42], ["shalwar_length", "Shalwar Length", 40],
        ["bottom", "Trouser Bottom (Paancha)", 8.5],
      ]) },
    },
  });
  const skV2 = await prisma.measurementSet.create({
    data: {
      groupId: skGroupId, ownerId: customerA.id, name: "Shalwar Kameez",
      garmentType: "SHALWAR_KAMEEZ", unit: "INCHES", version: 2,
      fitPreferences: "Relaxed fit, straight fall, no taper.",
      notes: "Updated after winter loss of weight. Sleeves 0.5in longer than v1.",
      values: { create: mkValues([
        ["neck", "Collar / Neck", 15.5], ["shoulder", "Shoulder", 17],
        ["chest", "Chest", 37], ["waist", "Waist", 33], ["hip", "Hip / Seat", 38.5],
        ["sleeve", "Sleeve Length", 24.5], ["wrist", "Cuff / Wrist", 9.5],
        ["kameez_length", "Kameez Length", 42], ["shalwar_length", "Shalwar Length", 40],
        ["bottom", "Trouser Bottom (Paancha)", 8.5],
      ]) },
    },
  });
  const kurtaSet = await prisma.measurementSet.create({
    data: {
      groupId: randomBytes(12).toString("hex"), ownerId: customerA.id,
      name: "Everyday Kurta", garmentType: "KURTA", unit: "INCHES", version: 1,
      fitPreferences: "Regular fit.",
      values: { create: mkValues([
        ["neck", "Collar / Neck", 15.5], ["shoulder", "Shoulder", 17],
        ["chest", "Chest", 37.5], ["waist", "Waist", 33.5],
        ["sleeve", "Sleeve Length", 23.5], ["wrist", "Cuff / Wrist", 9.5],
        ["kurta_length", "Kurta Length", 40],
      ]) },
    },
  });

  // Customer B: waistcoat set
  const vestSet = await prisma.measurementSet.create({
    data: {
      groupId: randomBytes(12).toString("hex"), ownerId: customerB.id,
      name: "Waistcoat", garmentType: "WAISTCOAT", unit: "CENTIMETERS", version: 1,
      fitPreferences: "Slim fit.",
      values: { create: mkValues([
        ["chest", "Chest", 100], ["waist", "Waist", 90], ["neck", "Neck", 39],
        ["shoulder", "Shoulder", 43], ["front_length", "Front Length", 68],
      ]) },
    },
  });

  // ---------- measurement shares ----------
  const shareToken = randomBytes(24).toString("hex"); // active demo share (token printed below)
  await prisma.measurementShare.create({
    data: {
      setId: skV2.id, ownerId: customerA.id,
      tailorProfileId: tailors["zaman-tailoring-house"].profile.id,
      tokenHash: sha256(shareToken), scope: "VIEW",
      expiresAt: daysFromNow(7), firstUsedAt: daysFromNow(-3), importedAt: daysFromNow(-3),
    },
  });
  const expiredToken = randomBytes(24).toString("hex");
  await prisma.measurementShare.create({
    data: {
      setId: skV1.id, ownerId: customerA.id, tailorProfileId: null,
      tokenHash: sha256(expiredToken), scope: "VIEW",
      expiresAt: daysFromNow(-10),
    },
  });
  const revokedToken = randomBytes(24).toString("hex");
  await prisma.measurementShare.create({
    data: {
      setId: kurtaSet.id, ownerId: customerA.id,
      tailorProfileId: tailors["khyber-stitch-craft"].profile.id,
      tokenHash: sha256(revokedToken), scope: "VIEW",
      expiresAt: daysFromNow(3), revokedAt: daysFromNow(-1),
    },
  });

  // ---------- tailor-side customers ----------
  const custRecA = await prisma.customer.create({
    data: {
      tailorProfileId: tailors["zaman-tailoring-house"].profile.id, userId: customerA.id,
      name: "Ayesha Khan", phone: "03011234567", email: "ayesha.khan@example.com",
      city: "Peshawar", notes: "Regular customer since 2019. Prefers relaxed fit.",
      source: "PLATFORM",
    },
  });
  const custRecImran = await prisma.customer.create({
    data: {
      tailorProfileId: tailors["zaman-tailoring-house"].profile.id,
      name: "Imran Safdar", phone: "03059998877", city: "Peshawar",
      notes: "Walk-in customer. Son's sherwani due before the December wedding.",
      source: "MANUAL",
    },
  });
  await prisma.customerMeasurement.create({
    data: {
      customerId: custRecImran.id, name: "Sherwani (wedding)",
      garmentType: "SHERWANI", unit: "INCHES",
      valuesJson: JSON.stringify([
        { field: "neck", label: "Collar / Neck", value: 16 },
        { field: "shoulder", label: "Shoulder", value: 18 },
        { field: "chest", label: "Chest", value: 40 },
        { field: "waist", label: "Waist", value: 36 },
        { field: "sleeve", label: "Sleeve Length", value: 25 },
        { field: "wrist", label: "Cuff / Wrist", value: 10 },
        { field: "sherwani_length", label: "Sherwani Length", value: 46 },
      ]),
      notes: "Taken in shop on 2 December. Second fitting scheduled.",
      source: "MANUAL",
    },
  });
  await prisma.customerMeasurement.create({
    data: {
      customerId: custRecA.id, name: "Shalwar Kameez (imported from share)",
      garmentType: "SHALWAR_KAMEEZ", unit: "INCHES",
      valuesJson: JSON.stringify([
        { field: "neck", label: "Collar / Neck", value: 15.5 },
        { field: "shoulder", label: "Shoulder", value: 17 },
        { field: "chest", label: "Chest", value: 37 },
        { field: "waist", label: "Waist", value: 33 },
        { field: "hip", label: "Hip / Seat", value: 38.5 },
        { field: "sleeve", label: "Sleeve Length", value: 24.5 },
        { field: "wrist", label: "Cuff / Wrist", value: 9.5 },
        { field: "kameez_length", label: "Kameez Length", value: 42 },
        { field: "shalwar_length", label: "Shalwar Length", value: 40 },
        { field: "bottom", label: "Trouser Bottom (Paancha)", value: 8.5 },
      ]),
      source: "IMPORTED", notes: "Imported from customer's share (v2).",
    },
  });

  // ---------- booking requests ----------
  const reqB = await prisma.bookingRequest.create({
    data: {
      customerId: customerB.id,
      tailorProfileId: tailors["zaman-tailoring-house"].profile.id,
      serviceId: tailors["zaman-tailoring-house"].services[3].id, // waistcoat
      garmentType: "WAISTCOAT",
      message: "Need a waistcoat for my brother's walima on the 28th. My measurements are on my profile.",
      preferredDate: daysFromNow(10),
      status: "PENDING",
    },
  });
  const reqA = await prisma.bookingRequest.create({
    data: {
      customerId: customerA.id,
      tailorProfileId: tailors["khyber-stitch-craft"].profile.id,
      serviceId: tailors["khyber-stitch-craft"].services[0].id,
      garmentType: "KURTA",
      message: "Two everyday kurtas, please.",
      preferredDate: daysFromNow(-14),
      status: "ACCEPTED", respondedAt: daysFromNow(-13),
    },
  });
  await prisma.bookingRequest.create({
    data: {
      customerId: customerC.id,
      tailorProfileId: tailors["lahore-craft-atelier"].profile.id,
      serviceId: tailors["lahore-craft-atelier"].services[1].id,
      garmentType: "SHIRT",
      message: "Three formal shirts.",
      status: "DECLINED", respondedAt: daysFromNow(-5),
      responseNote: "Fully booked this month — sorry! Please try again in January.",
    },
  });

  // ---------- orders ----------
  async function makeOrder(opts) {
    const order = await prisma.order.create({
      data: {
        orderNumber: opts.orderNumber, tailorProfileId: opts.tailorProfileId,
        customerId: opts.customerId, customerRecordId: opts.customerRecordId ?? null,
        bookingRequestId: opts.bookingRequestId ?? null, status: opts.status,
        dueDate: opts.dueDate, deliveryMethod: opts.deliveryMethod,
        deliveryAddress: opts.deliveryAddress ?? null, notes: opts.notes ?? null,
        items: { create: opts.items },
        statusHistory: {
          create: opts.history.map((h, i) => ({
            fromStatus: h.from ?? null, toStatus: h.to, note: h.note ?? null,
            changedById: opts.changedBy, createdAt: new Date(Date.now() - i * 26 * 60 * 60 * 1000),
          })),
        },
      },
    });
    if (opts.snapshot) {
      await prisma.orderMeasurementSnapshot.create({
        data: {
          orderId: order.id, setId: opts.snapshot.setId, groupName: opts.snapshot.groupName,
          version: opts.snapshot.version, unit: opts.snapshot.unit,
          valuesJson: JSON.stringify(opts.snapshot.values),
        },
      });
    }
    return order;
  }

  // A: completed order at Zaman with snapshot from her shalwar kameez v1
  const orderDone = await makeOrder({
    orderNumber: "TW-2026-100141",
    tailorProfileId: tailors["zaman-tailoring-house"].profile.id,
    customerId: customerA.id, customerRecordId: custRecA.id,
    status: "COMPLETED", dueDate: daysFromNow(-4),
    deliveryMethod: "PICKUP", notes: "Winter suit, blue cotton.",
    items: [
      { description: "Shalwar kameez — blue cotton", garmentType: "SHALWAR_KAMEEZ", price: 4800, quantity: 1 },
    ],
    changedBy: tailors["zaman-tailoring-house"].user.id,
    history: [
      { from: null, to: "IN_PROGRESS", note: "Order created after fitting." },
      { from: "IN_PROGRESS", to: "READY", note: "Ready for pickup." },
      { from: "READY", to: "COMPLETED", note: "Picked up in store." },
    ],
    snapshot: {
      setId: skV1.id, groupName: "Shalwar Kameez", version: 1, unit: "INCHES",
      values: mkValues([
        ["neck", "Collar / Neck", 15.5], ["shoulder", "Shoulder", 17],
        ["chest", "Chest", 38], ["waist", "Waist", 34], ["hip", "Hip / Seat", 39],
        ["sleeve", "Sleeve Length", 24], ["wrist", "Cuff / Wrist", 9.5],
        ["kameez_length", "Kameez Length", 42], ["shalwar_length", "Shalwar Length", 40],
        ["bottom", "Trouser Bottom (Paancha)", 8.5],
      ]),
    },
  });

  // A: in-progress order at Zaman (from her latest shared measurements)
  await makeOrder({
    orderNumber: "TW-2026-100156",
    tailorProfileId: tailors["zaman-tailoring-house"].profile.id,
    customerId: customerA.id, customerRecordId: custRecA.id,
    status: "IN_PROGRESS", dueDate: daysFromNow(6),
    deliveryMethod: "DELIVERY", deliveryAddress: "House 21, Street 4, Tehkal Payan, Peshawar",
    notes: "Kurta + trouser for Eid. Use shared measurement v2.",
    items: [
      { description: "Kurta — off-white Boski", garmentType: "KURTA", price: 4200, quantity: 1 },
      { description: "Trouser — matching", garmentType: "TROUSER", price: 1500, quantity: 1 },
    ],
    changedBy: tailors["zaman-tailoring-house"].user.id,
    history: [{ from: null, to: "IN_PROGRESS", note: "Order created from accepted request." }],
    snapshot: {
      setId: skV2.id, groupName: "Shalwar Kameez", version: 2, unit: "INCHES",
      values: mkValues([
        ["neck", "Collar / Neck", 15.5], ["shoulder", "Shoulder", 17],
        ["chest", "Chest", 37], ["waist", "Waist", 33], ["hip", "Hip / Seat", 38.5],
        ["sleeve", "Sleeve Length", 24.5], ["wrist", "Cuff / Wrist", 9.5],
        ["kameez_length", "Kameez Length", 42], ["shalwar_length", "Shalwar Length", 40],
        ["bottom", "Trouser Bottom (Paancha)", 8.5],
      ]),
    },
  });

  // B: completed order at Khyber with review
  const orderB = await makeOrder({
    orderNumber: "TW-2026-100162",
    tailorProfileId: tailors["khyber-stitch-craft"].profile.id,
    customerId: customerB.id,
    status: "COMPLETED", dueDate: daysFromNow(-9),
    deliveryMethod: "PICKUP",
    items: [{ description: "Kurta — grey wash-and-wear", garmentType: "KURTA", price: 2200, quantity: 2 }],
    changedBy: tailors["khyber-stitch-craft"].user.id,
    history: [
      { from: null, to: "IN_PROGRESS" },
      { from: "IN_PROGRESS", to: "READY", note: "Both kurtas ready." },
      { from: "READY", to: "COMPLETED" },
    ],
  });

  // C: completed order at Lahore Craft Atelier (review reported -> admin demo)
  const orderC = await makeOrder({
    orderNumber: "TW-2026-100170",
    tailorProfileId: tailors["lahore-craft-atelier"].profile.id,
    customerId: customerC.id,
    status: "COMPLETED", dueDate: daysFromNow(-2),
    deliveryMethod: "DELIVERY", deliveryAddress: "Flat 9-B, Askari X, Lahore",
    items: [{ description: "Made-measure shirt — white poplin", garmentType: "SHIRT", price: 3400, quantity: 3 }],
    changedBy: tailors["lahore-craft-atelier"].user.id,
    history: [
      { from: null, to: "IN_PROGRESS" },
      { from: "IN_PROGRESS", to: "READY" },
      { from: "READY", to: "COMPLETED", note: "Delivered by rider." },
    ],
  });

  // ---------- reviews ----------
  const reviewA = await prisma.review.create({
    data: {
      tailorProfileId: tailors["zaman-tailoring-house"].profile.id, customerId: customerA.id,
      orderId: orderDone.id, rating: 5,
      comment:
        "Zaman bhai measured everything himself and the fall is perfect. The hand-finished collar is worth every rupee.",
      status: "VISIBLE",
    },
  });
  const reviewB = await prisma.review.create({
    data: {
      tailorProfileId: tailors["khyber-stitch-craft"].profile.id, customerId: customerB.id,
      orderId: orderB.id, rating: 4,
      comment: "Good everyday kurtas, delivered on time. Collar could be slightly tighter.",
      status: "VISIBLE",
    },
  });
  const reviewC = await prisma.review.create({
    data: {
      tailorProfileId: tailors["lahore-craft-atelier"].profile.id, customerId: customerC.id,
      orderId: orderC.id, rating: 1,
      comment: "Cheap quality!!! Go elsewhere — call me at 0300-XXX-XXXX and I will sell you better shirts.",
      status: "VISIBLE",
    },
  });
  await prisma.report.create({
    data: {
      reporterId: tailors["lahore-craft-atelier"].user.id, reviewId: reviewC.id,
      reason: "Spam / suspected fake review",
      details: "This review contains a phone number and advertises another seller. Please moderate.",
      status: "OPEN",
    },
  });

  // ---------- notifications ----------
  const zUser = tailors["zaman-tailoring-house"].user.id;
  const kUser = tailors["khyber-stitch-craft"].user.id;
  await prisma.notification.createMany({
    data: [
      // tailor Zaman
      { userId: zUser, type: "REQUEST", title: "New booking request", body: "Bilal Ahmed requested a waistcoat for his brother's walima.", link: "/workspace/requests" },
      { userId: zUser, type: "REVIEW", title: "New 5-star review", body: "Ayesha Khan reviewed order TW-2026-100141.", link: "/workspace/orders/" + orderDone.id },
      // customer A
      { userId: customerA.id, type: "ORDER", title: "Order TW-2026-100156 in progress", body: "Zaman Tailoring House started your Eid kurta and trouser.", link: "/my-orders" },
      { userId: customerA.id, type: "SHARE", title: "Measurements shared", body: "You shared Shalwar Kameez (v2) with Zaman Tailoring House.", link: "/my-measurements/" + skV2.id },
      { userId: customerA.id, type: "SHARE", title: "Measurements accessed", body: "Zaman Tailoring House imported your shared Shalwar Kameez measurements.", link: "/my-measurements" },
      // customer B
      { userId: customerB.id, type: "REQUEST", title: "Request sent", body: "Your booking request for a waistcoat is awaiting Zaman Tailoring House's response.", link: "/requests" },
      // admin digest
      { userId: admin.id, type: "ADMIN", title: "1 listing awaiting review", body: "Saddar Gentleman's Wear (Peshawar) has submitted a listing for approval.", link: "/admin/listings" },
      // khyber
      { userId: kUser, type: "REVIEW", title: "New 4-star review", body: "Bilal Ahmed reviewed order TW-2026-100162.", link: "/workspace/orders" },
    ],
  });

  await prisma.adminAction.create({
    data: {
      adminId: admin.id, action: "APPROVE_LISTING",
      targetType: "TailorProfile", targetId: tailors["zaman-tailoring-house"].profile.id,
      reason: "Verified shop documents.",
      createdAt: daysFromNow(-60),
    },
  });

  console.log("Seed complete.");
  console.log("-----------------------------------------------------------------");
  console.log("DEMO ACCOUNTS");
  console.log(`  Admin    admin@threadworks.pk / ${PW_ADMIN}`);
  console.log(`  Customer ayesha.khan@example.com / ${PW_CUSTOMER}  (Customer A)`);
  console.log(`  Customer bilal.ahmed@example.com / ${PW_CUSTOMER}  (Customer B)`);
  console.log(`  Customer sana.malik@example.com / ${PW_CUSTOMER}  (Customer C, Lahore)`);
  console.log(`  Tailor   zaman@threadworks.pk / ${PW_TAILOR}  (Zaman Tailoring House, APPROVED)`);
  console.log(`  Tailor   saddar@threadworks.pk / ${PW_TAILOR}  (PENDING listing)`);
  console.log(`  Tailor   modeltown@threadworks.pk / ${PW_TAILOR}  (SUSPENDED listing)`);
  console.log("Active demo share token (Customer A -> Zaman):");
  console.log(`  /workspace/measurements/import?token=${shareToken}`);
  console.log("-----------------------------------------------------------------");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
