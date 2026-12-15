#!/usr/bin/env node
// ThreadWorks backend security & workflow tests.
// Run against the live dev server. Every check asserts server-side enforcement
// (not just UI hiding). Exits non-zero on any failure.
import { createHash } from "node:crypto";

const BASE = process.env.BASE_URL || "http://127.0.0.1:3000";
let passed = 0;
let failed = 0;
const failures = [];

function check(name, cond, detail = "") {
  if (cond) {
    passed++;
    console.log(`  PASS  ${name}`);
  } else {
    failed++;
    failures.push(name);
    console.log(`  FAIL  ${name} ${detail}`);
  }
}

function jar() {
  return { cookie: null };
}

async function req(session, method, path, body, extra = {}) {
  const headers = { ...(extra.headers || {}) };
  if (session?.cookie) headers.cookie = session.cookie;
  if (body !== undefined) headers["content-type"] = "application/json";
  const res = await fetch(BASE + path, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  const setCookie = res.headers.get("set-cookie");
  if (session && setCookie) {
    session.cookie = setCookie.split(";")[0];
  }
  let payload = null;
  try {
    payload = await res.json();
  } catch {
    /* ignore */
  }
  // Dev-server hot-reload can transiently 500 a freshly compiled route; retry once.
  if (payload === null && res.status >= 500) {
    await new Promise((r) => setTimeout(r, 1200));
    const res2 = await fetch(BASE + path, {
      method: method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      redirect: "manual",
    });
    try {
      payload = await res2.json();
      return { status: res2.status, body: payload };
    } catch {
      /* ignore */
    }
  }
  return { status: res.status, body: payload };
}

const login = async (email, password) => {
  const s = jar();
  const r = await req(s, "POST", "/api/auth/login", { email, password });
  if (r.status !== 200) throw new Error(`login failed for ${email}: ${r.status} ${JSON.stringify(r.body)}`);
  return s;
};

const register = async (data) => {
  const s = jar();
  const r = await req(s, "POST", "/api/auth/register", data);
  if (r.status !== 201) throw new Error(`register failed: ${r.status} ${JSON.stringify(r.body)}`);
  return s;
};

console.log("=== 1. Authentication ===");
const admin = await login("admin@threadworks.pk", "Admin#2026");
const custA = await login("ayesha.khan@example.com", "Customer#2026");
const custB = await login("bilal.ahmed@example.com", "Customer#2026");
const tailorA = await login("zaman@threadworks.pk", "Tailor#2026");
const tailorB = await login("khyber@threadworks.pk", "Tailor#2026");
check("seeded accounts sign in", true);

const bad = jar();
const badLogin = await req(bad, "POST", "/api/auth/login", { email: "ayesha.khan@example.com", password: "wrong" });
check("wrong password rejected (401)", badLogin.status === 401);

// A suspended LISTING does not disable the account; suspension is per-user (tested in section 7).

console.log("=== 2. Session & identity ===");
const me = await req(custA, "GET", "/api/auth/me");
check("GET /api/auth/me returns session user", me.status === 200 && me.body?.data?.user?.role === "CUSTOMER");

console.log("=== 3. Cross-customer isolation ===");
const listA = await req(custA, "GET", "/api/measurements");
const setA = listA.body.data.sets[0];
check("customer A sees own measurement sets", listA.status === 200 && listA.body.data.sets.length >= 2);

const crossMeas = await req(custB, "GET", `/api/measurements/${setA.id}`);
check("customer B cannot read A's measurement set (403)", crossMeas.status === 403);

const crossMeasVersion = await req(custB, "PUT", `/api/measurements/${setA.id}/versions`, {
  name: "hacked", garmentType: "KURTA", unit: "INCHES", values: [{ field: "chest", label: "Chest", value: 1 }],
});
check("customer B cannot add a version to A's set (403)", crossMeasVersion.status === 403);

const ordersB = await req(custB, "GET", "/api/orders");
check("customer B only sees own orders", ordersB.status === 200 && ordersB.body.data.orders.every((o) => o.orderNumber !== "TW-2026-100141"));

const ordersA = await req(custA, "GET", "/api/orders");
const orderA = ordersA.body.data.orders.find((o) => o.orderNumber === "TW-2026-100141");
const crossOrder = await req(custB, "GET", `/api/orders/${orderA.id}`);
check("customer B cannot read A's order (403)", crossOrder.status === 403);

// Fresh customer C round-trip
const custC = await register({
  role: "CUSTOMER", fullName: "Test Customer C", email: `test.c.${Date.now()}@example.com`,
  phone: "03009999999", city: "Peshawar", password: "Testing#2026",
});
const cSet = await req(custC, "POST", "/api/measurements", {
  name: "Private set", garmentType: "KURTA", unit: "INCHES",
  values: [{ field: "chest", label: "Chest", value: 38 }],
});
check("fresh customer can create a measurement set (201)", cSet.status === 201);
const crossC = await req(custB, "GET", `/api/measurements/${cSet.body.data.set.id}`);
check("customer B cannot read fresh customer C's set (403)", crossC.status === 403);

console.log("=== 4. Cross-tailor isolation ===");
const tAcustomers = await req(tailorA, "GET", "/api/customers");
const recA = tAcustomers.body.data.customers[0];
check("tailor A sees own customer records", tAcustomers.status === 200 && tAcustomers.body.data.customers.length >= 2);

const crossCust = await req(tailorB, "GET", `/api/customers/${recA.id}`);
check("tailor B cannot read tailor A's customer record (403)", crossCust.status === 403);

const crossMeasRec = await req(tailorB, "PATCH", `/api/customer-measurements/${recA.id}`, {
  name: "x", garmentType: "KURTA", unit: "INCHES", values: [{ field: "chest", label: "Chest", value: 1 }],
});
check("tailor B cannot patch tailor A's records (403/404)", crossMeasRec.status === 403 || crossMeasRec.status === 404);

// Tailor B tries to snapshot customer A's master set without authorisation
const unauthSnapshot = await req(tailorB, "POST", "/api/orders", {
  customerRecordId: "", customerUserId: "",
  deliveryMethod: "PICKUP",
  items: [{ description: "Sneak order", garmentType: "KURTA", price: 100, quantity: 1 }],
  measurementSetId: setA.id,
});
check("tailor B cannot snapshot unshared measurements (403/400/404)", [400, 403, 404].includes(unauthSnapshot.status));

console.log("=== 5. Secure measurement sharing ===");
const share = await req(custA, "POST", "/api/shares", {
  setId: setA.id, tailorProfileId: "", expiresInDays: 7,
});
check("customer A creates a share, token returned once", share.status === 201 && typeof share.body.data.token === "string");

const tokenA = share.body.data.token;
const wrongTailor = await req(tailorB, "POST", "/api/shares/redeem", { token: tokenA });
check("open share: another approved tailor CAN redeem", wrongTailor.status === 200);

const tList = await req(custA, "GET", "/api/tailors?sort=name");
const zamans = tList.body.data.tailors.find((t) => t.shopName === "Zaman Tailoring House");
const targetedShare = await req(custA, "POST", "/api/shares", {
  setId: setA.id, tailorProfileId: zamans.id, expiresInDays: 3,
});
const targetedToken = targetedShare.body.data.token;
const wrongTarget = await req(tailorB, "POST", "/api/shares/redeem", { token: targetedToken });
check("targeted share rejected for a different tailor (403)", wrongTarget.status === 403);
const rightTarget = await req(tailorA, "POST", "/api/shares/redeem", { token: targetedToken });
check("targeted share accepted for the intended tailor (200)", rightTarget.status === 200);

const revoke = await req(custA, "POST", `/api/shares/${targetedShare.body.data.share.id}/revoke`, {});
check("customer revokes the share", revoke.status === 200);
const revokedUse = await req(tailorA, "POST", "/api/shares/redeem", { token: targetedToken });
check("revoked token rejected (410)", revokedUse.status === 410);

const bogusToken = await req(tailorA, "POST", "/api/shares/redeem", { token: "deadbeef".repeat(8) });
check("bogus token rejected (404)", bogusToken.status === 404);

const openTailor = await req(tailorB, "POST", "/api/shares/redeem", { token: "x".repeat(10) });
check("short/invalid token rejected (400/404)", [400, 404].includes(openTailor.status));

console.log("=== 6. Unapproved listings hidden ===");
const pendingTailor = await register({
  role: "TAILOR", fullName: "Pending Tailor", email: `pending.${Date.now()}@example.com`,
  phone: "03008888888", city: "Peshawar", password: "Testing#2026", shopName: "Secret Test Shop",
});
const pendingSlugRes = await req(pendingTailor, "GET", "/api/store");
const pendingSlug = pendingSlugRes.body.data.profile.slug;

const publicList = await req(jar(), "GET", "/api/tailors");
check("pending tailor NOT in public discovery", !publicList.body.data.tailors.some((t) => t.shopName === "Secret Test Shop"));

const publicProfile = await req(jar(), "GET", `/api/tailors/${pendingSlug}`);
check("pending tailor profile 404 for visitors", publicProfile.status === 404);

const bookingToPending = await req(custA, "POST", "/api/booking-requests", {
  tailorProfileId: pendingSlugRes.body.data.profile.id, garmentType: "KURTA",
});
check("cannot book a pending tailor (404)", bookingToPending.status === 404);

// Tailor completes the listing (city/description/service) — approval requires completeness
const completeStore = await req(pendingTailor, "PATCH", "/api/store", {
  shopName: "Secret Test Shop", description: "A complete test shop description for approval.",
  city: "Peshawar", phone: "03008888888",
});
check("tailor completes store profile (200)", completeStore.status === 200);
const addService = await req(pendingTailor, "PUT", "/api/store", {
  garment: "KURTA", name: "Test kurta stitching", isActive: true,
});
check("tailor adds a service (201)", addService.status === 201);

// Admin cannot approve an INCOMPLETE listing: verify by trying a fresh incomplete one
const incomplete = await register({
  role: "TAILOR", fullName: "Incomplete Tailor", email: `incomplete.${Date.now()}@example.com`,
  phone: "03007777777", city: "Peshawar", password: "Testing#2026", shopName: "Incomplete Shop",
});
const incompleteProfile = await req(incomplete, "GET", "/api/store");
const incompleteApprove = await req(admin, "POST", `/api/admin/listings/${incompleteProfile.body.data.profile.id}`, { action: "APPROVE" });
check("incomplete listing cannot be approved (409)", incompleteApprove.status === 409);

const pendId = pendingSlugRes.body.data.profile.id;
const approveRes = await req(admin, "POST", `/api/admin/listings/${pendId}`, { action: "APPROVE" });
check("admin approves pending listing", approveRes.status === 200);
const afterApprove = await req(jar(), "GET", `/api/tailors/${pendingSlug}`);
check("approved tailor now public", afterApprove.status === 200);
// cleanup: suspend it again so discovery stays tidy
await req(admin, "POST", `/api/admin/listings/${pendId}`, { action: "SUSPEND", reason: "test cleanup" });

console.log("=== 7. Privilege escalation attempts ===");
const noAdmin = await req(custA, "GET", "/api/admin/stats");
check("customer cannot read admin stats (403)", noAdmin.status === 403);
const noAdminDecision = await req(custA, "POST", `/api/admin/listings/${pendId}`, { action: "APPROVE" });
check("customer cannot approve listings (403)", noAdminDecision.status === 403);
const tailorNoAdmin = await req(tailorA, "POST", `/api/admin/users/${pendId}/status`, { action: "SUSPEND" });
check("tailor cannot suspend users (403)", tailorNoAdmin.status === 403);

const adminRole = jar();
const adminRoleReg = await req(adminRole, "POST", "/api/auth/register", {
  role: "ADMIN", fullName: "Sneaky", email: `sneaky.${Date.now()}@example.com`,
  city: "Peshawar", password: "Testing#2026",
});
check("cannot register with role ADMIN (400)", adminRoleReg.status === 400);

console.log("=== 8. Order workflow & transitions ===");
const tOrders = await req(tailorA, "GET", "/api/orders");
const completedOrder = tOrders.body.data.orders.find((o) => o.orderNumber === "TW-2026-100141");
const invalidTransition = await req(tailorA, "POST", `/api/orders/${completedOrder.id}/status`, { status: "READY" });
check("completed order cannot move to READY (409)", invalidTransition.status === 409);

// create a fresh order for customer A from tailor A
const tArecs = tAcustomers.body.data.customers;
const linkedRec = tArecs.find((c) => c.linkedUser);
const newOrder = await req(tailorA, "POST", "/api/orders", {
  customerRecordId: linkedRec?.id ?? "", customerUserId: linkedRec?.linkedUser?.id ?? "",
  deliveryMethod: "PICKUP", dueDate: new Date(Date.now() + 5 * 864e5).toISOString().slice(0, 10),
  items: [{ description: "Test kurta", garmentType: "KURTA", price: 2500, quantity: 1 }],
});
check("tailor creates order (201)", newOrder.status === 201);
const newOrderId = newOrder.body.data.order.id;

const badTailor = await req(tailorB, "POST", `/api/orders/${newOrderId}/status`, { status: "READY" });
check("tailor B cannot update tailor A's order (403)", badTailor.status === 403);

const ready = await req(tailorA, "POST", `/api/orders/${newOrderId}/status`, { status: "READY" });
check("IN_PROGRESS -> READY allowed", ready.status === 200);
const done = await req(tailorA, "POST", `/api/orders/${newOrderId}/status", { status: "COMPLETED" });
check("READY -> COMPLETED allowed", done.status === 200);
const afterDone = await req(tailorA, "POST", `/api/orders/${newOrderId}/status", { status: "READY" });
check("COMPLETED is terminal (409)", afterDone.status === 409);

console.log("=== 9. Reviews eligibility ===");
const reviewB = await req(custB, "POST", "/api/reviews", { orderId: newOrderId, rating: 3 });
check("customer B cannot review A's order (403)", reviewB.status === 403);
const reviewA = await req(custA, "POST", "/api/reviews", { orderId: newOrderId, rating: 5, comment: "Test review" });
check("customer A can review own completed order (201)", reviewA.status === 201);
const reviewDup = await req(custA, "POST", "/api/reviews", { orderId: newOrderId, rating: 4 });
check("second review for same order blocked (409)", reviewDup.status === 409);

console.log("=== 10. Booking request flow ===");
const br = await req(custB, "POST", "/api/booking-requests", {
  tailorProfileId: zamans.id, garmentType: "SHERWANI", message: "Security test request",
});
check("customer B sends booking request (201)", br.status === 201);
const brId = br.body.data.request.id;
const dupBr = await req(custB, "POST", "/api/booking-requests", {
  tailorProfileId: zamans.id, garmentType: "WAISTCOAT",
});
check("duplicate pending request blocked (409)", dupBr.status === 409);

const wrongShopRespond = await req(tailorB, "POST", `/api/booking-requests/${brId}/respond`, { action: "ACCEPT" });
check("tailor B cannot respond to tailor A's request (403)", wrongShopRespond.status === 403);

const accept = await req(tailorA, "POST", `/api/booking-requests/${brId}/respond`, { action: "ACCEPT" });
check("tailor A accepts request", accept.status === 200);

const cancelAccepted = await req(custB, "POST", `/api/booking-requests/${brId}/cancel`, {});
check("cannot cancel an accepted request (409)", cancelAccepted.status === 409);

const orderFromRequest = await req(tailorA, "POST", "/api/orders", {
  bookingRequestId: brId, deliveryMethod: "PICKUP",
  items: [{ description: "Walima waistcoat", garmentType: "WAISTCOAT", price: 5000, quantity: 1 }],
});
check("order created from accepted request (201)", orderFromRequest.status === 201);
const orderFromRequestDup = await req(tailorA, "POST", "/api/orders", {
  bookingRequestId: brId, deliveryMethod: "PICKUP",
  items: [{ description: "dup", garmentType: "WAISTCOAT", price: 1, quantity: 1 }],
});
check("second order from same request blocked (409)", orderFromRequestDup.status === 409);

console.log("=== 11. Customer cancel + notifications ===");
const notifB = await req(custB, "GET", "/api/notifications");
check("customer B received notifications for request/acceptance", notifB.status === 200 && notifB.body.data.notifications.length >= 2);

const cancelOrder = await req(custB, "POST", `/api/orders/${orderFromRequest.body.data.order.id}/cancel`, {});
check("customer cancels own order", cancelOrder.status === 200);

const notifTailorA = await req(tailorA, "GET", "/api/notifications");
const hasCancelNote = notifTailorA.body.data.notifications.some((n) => n.title.includes("cancelled"));
check("tailor notified of cancellation", hasCancelNote);

console.log("=== 12. Measurement versioning ===");
const v1 = await req(custA, "GET", `/api/measurements/${setA.id}`);
const currentVersion = v1.body.data.set.version;
const newVersion = await req(custA, "PUT", `/api/measurements/${setA.id}/versions`, {
  name: setA.name, garmentType: setA.garmentType, unit: "INCHES",
  values: [{ field: "chest", label: "Chest", value: 36 }],
});
check("new version created (201)", newVersion.status === 201 && newVersion.body.data.set.version === currentVersion + 1);
const hist = await req(custA, "GET", `/api/measurements/${newVersion.body.data.set.id}`);
check("history keeps all versions", hist.body.data.history.length >= currentVersion + 1);

console.log("=== 13. Audit log ===");
const audit = await req(admin, "GET", "/api/admin/audit-log");
check("audit log records decisions", audit.status === 200 && audit.body.data.actions.length >= 3);
check("audit log lists listing decision", audit.body.data.actions.some((a) => a.action.startsWith("LISTING")));

console.log("\n=========================================");
console.log(`RESULT: ${passed} passed, ${failed} failed`);
if (failed > 0) {
  console.log("Failed checks:");
  failures.forEach((f) => console.log("  - " + f));
  process.exit(1);
}
