import { createHash } from "node:crypto";
import { config } from "dotenv";
import { Client } from "pg";
import { z } from "zod";
import { getAllProducts } from "@/lib/products";

config({ path: ".env.local" });

const seedEnvSchema = z.object({
  DATABASE_URL_UNPOOLED: z.string().url().refine((value) => {
    const protocol = new URL(value).protocol;
    return protocol === "postgres:" || protocol === "postgresql:";
  }, "Expected a Postgres connection string"),
  SEED_ADMIN_EMAIL: z.union([z.string().email(), z.literal("")]).optional()
}).strict();

function stableUuid(namespace: string, value: string): string {
  const hex = createHash("sha256").update(`${namespace}:${value}`).digest("hex").slice(0, 32);
  const variant = ((parseInt(hex.charAt(16), 16) & 0x3) | 0x8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-5${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20)}`;
}

async function main(): Promise<void> {
  const parsedEnv = seedEnvSchema.safeParse({
    DATABASE_URL_UNPOOLED: process.env.DATABASE_URL_UNPOOLED,
    SEED_ADMIN_EMAIL: process.env.SEED_ADMIN_EMAIL
  });
  if (!parsedEnv.success) {
    throw new Error("Invalid seed environment");
  }
  const env = parsedEnv.data;
  const client = new Client({
    connectionString: env.DATABASE_URL_UNPOOLED,
    ssl: { rejectUnauthorized: true }
  });

  try {
    await client.connect();
    await client.query("begin");

    const products = getAllProducts();
    const categoryDefinitions = [
      { label: "Rings", slug: "rings" },
      { label: "Earrings", slug: "earrings" },
      { label: "Necklaces", slug: "necklaces" },
      { label: "Bracelets", slug: "bracelets" },
      { label: "High Jewelry", slug: "high-jewelry" }
    ] as const;

    for (const [index, category] of categoryDefinitions.entries()) {
      const matching = products.find((product) => product.categorySlug === category.slug || product.categoryName === category.label);
      const representative = matching ?? products.find((product) => product.isBestseller);
      await client.query(
        `insert into public.categories (name, slug, image, is_active, sort_order)
         values ($1, $2, $3, true, $4)
         on conflict (slug) do update set
           name = excluded.name,
           image = excluded.image,
           is_active = true,
           sort_order = excluded.sort_order,
           updated_at = now()`,
        [category.label, category.slug, representative ? representative.image : null, index + 1]
      );
    }

    const categorySlugs = categoryDefinitions.map((category) => category.slug);
    const categoryResult = await client.query<{ id: string; slug: string }>(
      `select id, slug from public.categories where slug = any($1::text[])`,
      [categorySlugs]
    );
    const categoryIds = new Map(categoryResult.rows.map((row) => [row.slug, row.id]));

    for (const product of products) {
      const categoryId = categoryIds.get(product.categorySlug);
      if (!categoryId) {
        throw new Error("Missing seeded category");
      }
      const images = [product.image];
      if (product.hoverImage) {
        images.push(product.hoverImage);
      }
      await client.query(
        `insert into public.products (name, slug, description, price, compare_at_price, sku, stock, category_id, images, is_active, is_featured)
         values ($1, $2, $3, $4, $5, $6, 100, $7, $8::text[], true, $9)
         on conflict (slug) do update set
           name = excluded.name,
           description = excluded.description,
           price = excluded.price,
           compare_at_price = excluded.compare_at_price,
           sku = excluded.sku,
           category_id = excluded.category_id,
           images = excluded.images,
           is_active = true,
           is_featured = excluded.is_featured,
           updated_at = now()`,
        [
          product.name,
          product.slug,
          product.description,
          product.price,
          product.compareAtPrice,
          product.id.toUpperCase(),
          categoryId,
          images,
          product.isBestseller || product.isNew
        ]
      );
    }

    const zone = {
      slug: "pk-us",
      name: "Pakistan and United States",
      regions: ["PK", "US"],
      sortOrder: 1
    };
    const zoneId = stableUuid("shipping-zone", zone.slug);
    await client.query(
      `insert into public.shipping_zones (id, name, regions, is_active, sort_order)
       values ($1, $2, $3::text[], true, $4)
       on conflict (id) do update set
         name = excluded.name,
         regions = excluded.regions,
         is_active = true,
         sort_order = excluded.sort_order,
         updated_at = now()`,
      [zoneId, zone.name, zone.regions, zone.sortOrder]
    );

    const rate = {
      name: "Complimentary Insured Shipping",
      flatFee: 0,
      freeShippingThreshold: 0,
      estimatedDays: "5-7 business days"
    };
    const rateId = stableUuid("shipping-rate", `${zoneId}:${rate.name}`);
    await client.query(
      `insert into public.shipping_rates (id, zone_id, name, flat_fee, free_shipping_threshold, estimated_days, is_active)
       values ($1, $2, $3, $4, $5, $6, true)
       on conflict (id) do update set
         zone_id = excluded.zone_id,
         name = excluded.name,
         flat_fee = excluded.flat_fee,
         free_shipping_threshold = excluded.free_shipping_threshold,
         estimated_days = excluded.estimated_days,
         is_active = true,
         updated_at = now()`,
      [rateId, zoneId, rate.name, rate.flatFee, rate.freeShippingThreshold, rate.estimatedDays]
    );

    await client.query(
      `insert into public.store_settings (id, store_name, currency, tax_rate, cod_enabled)
       values (true, 'MIKUCHARMS', 'PKR', 0, true)
       on conflict (id) do update set
         store_name = excluded.store_name,
         currency = excluded.currency,
         tax_rate = excluded.tax_rate,
         cod_enabled = excluded.cod_enabled,
         updated_at = now()`
    );

    const coupons = [
      { code: "CELESTIAL10", type: "percent", value: 10, minOrder: 1000, usageLimit: 100 },
      { code: "WELCOME250", type: "fixed", value: 250, minOrder: 2000, usageLimit: 50 },
      { code: "VIP15", type: "percent", value: 15, minOrder: 5000, usageLimit: 25 }
    ] as const;

    for (const coupon of coupons) {
      await client.query(
        `insert into public.coupons (code, type, value, min_order, usage_limit, is_active)
         values ($1, $2, $3, $4, $5, true)
         on conflict (code) do update set
           type = excluded.type,
           value = excluded.value,
           min_order = excluded.min_order,
           usage_limit = excluded.usage_limit,
           is_active = true,
           updated_at = now()`,
        [coupon.code, coupon.type, coupon.value, coupon.minOrder, coupon.usageLimit]
      );
    }

    let adminPromoted = false;
    if (env.SEED_ADMIN_EMAIL) {
      await client.query(`select set_config('app.privileged', 'on', true)`);
      const adminResult = await client.query(
        `update public.profiles
         set role = 'admin', updated_at = now()
         where id = (select id from neon_auth.user where lower(email) = lower($1) limit 1)`,
        [env.SEED_ADMIN_EMAIL]
      );
      adminPromoted = (adminResult.rowCount ?? 0) > 0;
    }
    console.log(`admin_promoted=${adminPromoted}`);

    await client.query("commit");
  } catch (error: unknown) {
    await client.query("rollback").catch(() => undefined);
    throw error;
  } finally {
    await client.end().catch(() => undefined);
  }
}

void main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : "Unknown seed failure";
  console.error(`Neon seed failed: ${message}`);
  process.exitCode = 1;
});
