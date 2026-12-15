// Server-side queries used by public server-rendered pages (homepage,
// tailor profile). Authorisation is enforced before every query.

import "server-only";
import { prisma } from "./prisma";
import { ApiError } from "./api";

export interface TailorCardData {
  id: string;
  slug: string;
  shopName: string;
  tagline: string | null;
  city: string | null;
  area: string | null;
  coverImage: string | null;
  ratingAvg: number | null;
  ratingCount: number;
  services: string[];
  latitude: number | null;
  longitude: number | null;
}

/** Aggregate visible-review ratings per tailor profile. */
async function ratingAgg(tailorProfileIds: string[]) {
  if (tailorProfileIds.length === 0) return new Map<string, { avg: number; count: number }>();
  const rows = await prisma.review.groupBy({
    by: ["tailorProfileId"],
    where: { tailorProfileId: { in: tailorProfileIds }, status: "VISIBLE" },
    _avg: { rating: true },
    _count: { rating: true },
  });
  const map = new Map<string, { avg: number; count: number }>();
  for (const row of rows) {
    map.set(row.tailorProfileId, {
      avg: row._avg.rating ?? 0,
      count: row._count.rating,
    });
  }
  return map;
}

export async function approvedTailorCards(filter?: {
  city?: string;
  garment?: string;
  q?: string;
}): Promise<TailorCardData[]> {
  const profiles = await prisma.tailorProfile.findMany({
    where: {
      status: "APPROVED",
      ...(filter?.city ? { city: filter.city } : {}),
      ...(filter?.q
        ? {
            OR: [
              { shopName: { contains: filter.q } },
              { tagline: { contains: filter.q } },
              { area: { contains: filter.q } },
              { city: { contains: filter.q } },
            ],
          }
        : {}),
      ...(filter?.garment
        ? { services: { some: { garment: filter.garment, isActive: true } } }
        : {}),
    },
    include: {
      services: { where: { isActive: true }, select: { garment: true, name: true } },
    },
    orderBy: [{ city: "asc" }, { shopName: "asc" }],
  });

  const ratings = await ratingAgg(profiles.map((p) => p.id));
  return profiles.map((p) => {
    const r = ratings.get(p.id);
    return {
      id: p.id,
      slug: p.slug,
      shopName: p.shopName,
      tagline: p.tagline,
      city: p.city,
      area: p.area,
      coverImage: p.coverImage,
      ratingAvg: r && r.count > 0 ? r.avg : null,
      ratingCount: r?.count ?? 0,
      services: p.services.map((s) => s.name),
      latitude: p.latitude,
      longitude: p.longitude,
    };
  });
}

/** Featured tailors for the homepage: approved, highest-rated first. */
export async function featuredTailors(limit = 3): Promise<TailorCardData[]> {
  const cards = await approvedTailorCards();
  return cards
    .sort((a, b) => {
      const ar = a.ratingAvg ?? 0;
      const br = b.ratingAvg ?? 0;
      if (br !== ar) return br - ar;
      return b.ratingCount - a.ratingCount;
    })
    .slice(0, limit);
}

/**
 * Full public tailor profile. Public sees APPROVED only; the owner and admins
 * may also view their own / any profile (needed for preview after edits).
 */
export async function tailorBySlug(
  slug: string,
  viewer?: { id: string; role: string } | null
) {
  const profile = await prisma.tailorProfile.findUnique({
    where: { slug },
    include: {
      services: { where: { isActive: true }, orderBy: { createdAt: "asc" } },
      photos: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!profile) throw new ApiError(404, "This tailor profile does not exist.");

  const isOwner = viewer?.id === profile.userId;
  const isAdmin = viewer?.role === "ADMIN";
  if (profile.status !== "APPROVED" && !isOwner && !isAdmin) {
    throw new ApiError(404, "This tailor profile does not exist.");
  }

  const reviews = await prisma.review.findMany({
    where: { tailorProfileId: profile.id, status: "VISIBLE" },
    include: { customer: { select: { fullName: true } }, order: { select: { orderNumber: true } } },
    orderBy: { createdAt: "desc" },
    take: 20,
  });

  const agg = await ratingAgg([profile.id]);
  const rating = agg.get(profile.id);

  return { profile, reviews, ratingAvg: rating?.avg ?? null, ratingCount: rating?.count ?? 0 };
}

/** Approved tailor profiles that have coordinates — for the discovery map. */
export async function tailorMapPoints() {
  const profiles = await prisma.tailorProfile.findMany({
    where: { status: "APPROVED", latitude: { not: null }, longitude: { not: null } },
    select: {
      id: true,
      slug: true,
      shopName: true,
      city: true,
      area: true,
      latitude: true,
      longitude: true,
      tagline: true,
    },
  });
  return profiles;
}

/** Platform-level stats for the homepage hero (approved tailors, cities,
 *  completed orders, verified reviews). Cheap aggregate queries. */
export async function platformStats() {
  const [tailors, profiles, completed, reviews] = await Promise.all([
    prisma.tailorProfile.count({ where: { status: "APPROVED" } }),
    prisma.tailorProfile.findMany({
      where: { status: "APPROVED" },
      select: { city: true },
      distinct: ["city"],
    }),
    prisma.order.count({ where: { status: "COMPLETED" } }),
    prisma.review.count(),
  ]);
  return {
    tailors,
    cities: profiles.length,
    completedOrders: completed,
    reviews,
  };
}
