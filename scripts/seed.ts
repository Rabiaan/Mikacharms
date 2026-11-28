import { createHash } from "node:crypto";
import { config } from "dotenv";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSeedEnv } from "@/lib/env/server";
import type { Database } from "@/types/database";
import type { ShippingAddress } from "@/types/store";

config({ path: ".env.local" });
config({ path: ".env" });

type ProductInsert = Database["public"]["Tables"]["products"]["Insert"];
type VariantInsert = Database["public"]["Tables"]["product_variants"]["Insert"];
type CouponInsert = Database["public"]["Tables"]["coupons"]["Insert"];

interface QueryResult<T> {
  data: T;
  error: { message: string } | null;
}

function unwrap<T>(result: QueryResult<T>): Exclude<T, null> {
  if (result.error) {
    throw new Error(result.error.message);
  }
  if (result.data === null) {
    throw new Error("Query returned no data");
  }
  return result.data as Exclude<T, null>;
}

const imageUrl = (id: string): string =>
  `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1000&q=85`;

const address: ShippingAddress = {
  line1: "[PLACEHOLDER] STREET ADDRESS",
  line2: null,
  city: "[PLACEHOLDER] CITY",
  region: "[PLACEHOLDER] REGION",
  postal_code: "[PLACEHOLDER] POSTAL CODE",
  country: "US"
};

const seedIdempotencyKeys = [
  "00000000-0000-4000-8000-000000000001",
  "00000000-0000-4000-8000-000000000002",
  "00000000-0000-4000-8000-000000000003"
];

async function main(): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Seeding is not allowed in production");
  }

  const env = getSeedEnv();
  const admin = createAdminClient();

  const usersResult = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  if (usersResult.error) {
    throw new Error(usersResult.error.message);
  }

  if (env.SEED_ADMIN_EMAIL && env.SEED_ADMIN_PASSWORD) {
    let adminUserId = usersResult.data.users.find((user) => user.email === env.SEED_ADMIN_EMAIL)?.id;

    if (!adminUserId) {
      const created = await admin.auth.admin.createUser({
        email: env.SEED_ADMIN_EMAIL,
        password: env.SEED_ADMIN_PASSWORD,
        email_confirm: true,
        user_metadata: { full_name: "Mikacharms Admin" }
      });
      if (created.error || !created.data.user) {
        throw new Error(created.error?.message ?? "Admin user was not created");
      }
      adminUserId = created.data.user.id;
      console.log(`Created admin auth user: ${env.SEED_ADMIN_EMAIL}`);
    }

    unwrap(
      await admin
        .from("profiles")
        .update({ role: "admin", full_name: "Mikacharms Admin", phone: null })
        .eq("id", adminUserId)
        .select("id")
    );
    console.log("Admin profile promoted to role=admin");
  } else {
    console.log("Skipping admin seed; configure SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD to create one");
  }

  const categories = [
    { name: "Rings", slug: "rings", image: "/assets/images/mikacharms_rings_stone_pedestal.webp", sort_order: 1 },
    { name: "Earrings", slug: "earrings", image: "/assets/images/mikacharms_earrings_stone_pedestal.webp", sort_order: 2 },
    { name: "Necklaces", slug: "necklaces", image: "/assets/images/mikacharms_necklace_stone_pedestal.webp", sort_order: 3 },
    { name: "Bracelets", slug: "bracelets", image: "/assets/images/mikacharms_bracelet_stone_pedestal.webp", sort_order: 4 },
    { name: "High Jewelry", slug: "high-jewelry", image: "/assets/images/mikacharms_hero_hand.png", sort_order: 5 }
  ];

  const categoryRows = unwrap(
    await admin.from("categories").upsert(categories, { onConflict: "slug" }).select("id, slug")
  );
  const categoryIds = new Map(categoryRows.map((row) => [row.slug, row.id]));

  function categoryId(slug: string): string | null {
    return categoryIds.get(slug) ?? null;
  }

  const products: ProductInsert[] = [
    {
      name: "Celestial Radiance Solitaire Ring",
      slug: "celestial-radiance-solitaire-ring",
      description: "Cushion cut radiant diamond, VVS1 / F color, set in 18K solid yellow gold.",
      price: 3850,
      compare_at_price: 4200,
      sku: "MIKA-R-001",
      stock: 8,
      category_id: categoryId("rings"),
      images: [imageUrl("1605100804763-247f67b3557e"), imageUrl("1603561591411-07134e71a2a9")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Étoile Diamond Pavé Eternity Band",
      slug: "etoile-diamond-pave-eternity-band",
      description: "A continuous circle of hand-set brilliant diamonds in 18K white gold.",
      price: 1980,
      compare_at_price: null,
      sku: "MIKA-R-002",
      stock: 12,
      category_id: categoryId("rings"),
      images: [imageUrl("1603561596112-0a132b757442"), imageUrl("1605100804763-247f67b3557e")],
      is_active: true,
      is_featured: true
    },
    {
      name: "L'Aura South Sea Pearl & Diamond Drops",
      slug: "laura-south-sea-pearl-diamond-drops",
      description: "Luminous South Sea pearls suspended from pavé diamond drops.",
      price: 2450,
      compare_at_price: null,
      sku: "MIKA-E-001",
      stock: 6,
      category_id: categoryId("earrings"),
      images: [imageUrl("1630019852942-f89202989a59"), imageUrl("1535632066927-ab7c9ab60908")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Vénus Sculptural Statement Hoops",
      slug: "venus-sculptural-statement-hoops",
      description: "Sculptural hoops handcrafted in polished 18K yellow gold.",
      price: 1650,
      compare_at_price: null,
      sku: "MIKA-E-002",
      stock: 15,
      category_id: categoryId("earrings"),
      images: [imageUrl("1535632066927-ab7c9ab60908"), imageUrl("1630019852942-f89202989a59")],
      is_active: true,
      is_featured: false
    },
    {
      name: "Nova Celestial Medallion Pendant",
      slug: "nova-celestial-medallion-pendant",
      description: "An 18K gold medallion with a central diamond and celestial engraving.",
      price: 2150,
      compare_at_price: null,
      sku: "MIKA-N-001",
      stock: 9,
      category_id: categoryId("necklaces"),
      images: [imageUrl("1599643478518-a784e5dc4c8f"), imageUrl("1611591475103-4fa1b7765a7f")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Constellation Choker Collar",
      slug: "constellation-choker-collar",
      description: "A fine gold collar traced with diamonds like a night sky.",
      price: 5200,
      compare_at_price: null,
      sku: "MIKA-N-002",
      stock: 4,
      category_id: categoryId("necklaces"),
      images: [imageUrl("1515562141207-7a88fb7ce338"), imageUrl("1599643478518-a784e5dc4c8f")],
      is_active: true,
      is_featured: false
    },
    {
      name: "Hélios Hammered Gold Cuff",
      slug: "helios-hammered-gold-cuff",
      description: "Satin 18K hand-hammered gold with five flush-set celestial diamonds.",
      price: 2890,
      compare_at_price: null,
      sku: "MIKA-B-001",
      stock: 10,
      category_id: categoryId("bracelets"),
      images: [imageUrl("1611591475103-4fa1b7765a7f"), imageUrl("1515562141207-7a88fb7ce338")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Starlight Diamond Tennis Bracelet",
      slug: "starlight-diamond-tennis-bracelet",
      description: "Fifty-four ideal-cut round brilliant diamonds in white gold and platinum prongs.",
      price: 4600,
      compare_at_price: null,
      sku: "MIKA-B-002",
      stock: 5,
      category_id: categoryId("bracelets"),
      images: [imageUrl("1535632066927-ab7c9ab60908"), imageUrl("1611591475103-4fa1b7765a7f")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Astral Nocturne Royal Sapphire Ring",
      slug: "astral-nocturne-royal-sapphire-ring",
      description: "Unheated Ceylon royal blue sapphire with 1.4ct diamonds in platinum 950.",
      price: 8900,
      compare_at_price: null,
      sku: "MIKA-HJ-001",
      stock: 3,
      category_id: categoryId("high-jewelry"),
      images: [imageUrl("1605100804763-247f67b3557e"), imageUrl("1602751584552-8ba73aad10e1")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Orion Emerald & Shield Diamond Necklace",
      slug: "orion-emerald-shield-diamond-necklace",
      description: "Muzo Colombian minor-oil emerald framed by shield-cut diamonds in 18K yellow gold.",
      price: 12400,
      compare_at_price: null,
      sku: "MIKA-HJ-002",
      stock: 2,
      category_id: categoryId("high-jewelry"),
      images: [imageUrl("1599643478518-a784e5dc4c8f"), imageUrl("1515562141207-7a88fb7ce338")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Aurora Celestial Pearl Cuff",
      slug: "aurora-celestial-pearl-cuff",
      description: "A sculptural gold cuff set with a single baroque pearl.",
      price: 3200,
      compare_at_price: null,
      sku: "MIKA-B-003",
      stock: 7,
      category_id: categoryId("bracelets"),
      images: [imageUrl("1515562141207-7a88fb7ce338"), imageUrl("1611591475103-4fa1b7765a7f")],
      is_active: true,
      is_featured: false
    },
    {
      name: "Midnight Halo Diamond Pendant",
      slug: "midnight-halo-diamond-pendant",
      description: "A brilliant diamond surrounded by a halo of pavé-set stones.",
      price: 6750,
      compare_at_price: null,
      sku: "MIKA-HJ-003",
      stock: 3,
      category_id: categoryId("high-jewelry"),
      images: [imageUrl("1599643478518-a784e5dc4c8f"), imageUrl("1605100804763-247f67b3557e")],
      is_active: true,
      is_featured: true
    },
    {
      name: "Solstice Eternity Ring",
      slug: "solstice-eternity-ring",
      description: "Alternating baguette and round diamonds in a continuous 18K gold band.",
      price: 4100,
      compare_at_price: null,
      sku: "MIKA-R-003",
      stock: 6,
      category_id: categoryId("rings"),
      images: [imageUrl("1603561596112-0a132b757442"), imageUrl("1605100804763-247f67b3557e")],
      is_active: true,
      is_featured: false
    }
  ];

  const productRows = unwrap(
    await admin.from("products").upsert(products, { onConflict: "slug" }).select("id, slug")
  );
  const productIds = new Map(productRows.map((row) => [row.slug, row.id]));

  function productId(slug: string): string {
    const id = productIds.get(slug);
    if (!id) {
      throw new Error(`Missing seeded product: ${slug}`);
    }
    return id;
  }

  const variants: VariantInsert[] = [
    { product_id: productId("celestial-radiance-solitaire-ring"), option_name: "Ring Size", option_value: "6", stock: 3, sku: "MIKA-R-001-06" },
    { product_id: productId("celestial-radiance-solitaire-ring"), option_name: "Ring Size", option_value: "7", stock: 3, sku: "MIKA-R-001-07" },
    { product_id: productId("etoile-diamond-pave-eternity-band"), option_name: "Ring Size", option_value: "6", stock: 5, sku: "MIKA-R-002-06" },
    { product_id: productId("etoile-diamond-pave-eternity-band"), option_name: "Ring Size", option_value: "8", stock: 4, sku: "MIKA-R-002-08" },
    { product_id: productId("venus-sculptural-statement-hoops"), option_name: "Finish", option_value: "Polished", stock: 8, sku: "MIKA-E-002-POL" },
    { product_id: productId("venus-sculptural-statement-hoops"), option_name: "Finish", option_value: "Satin", price_override: 1750, stock: 5, sku: "MIKA-E-002-SAT" },
    { product_id: productId("helios-hammered-gold-cuff"), option_name: "Size", option_value: "Small", stock: 4, sku: "MIKA-B-001-S" },
    { product_id: productId("helios-hammered-gold-cuff"), option_name: "Size", option_value: "Large", price_override: 3100, stock: 3, sku: "MIKA-B-001-L" }
  ];

  unwrap(await admin.from("product_variants").upsert(variants, { onConflict: "sku" }).select("id"));
  console.log(`Seeded ${categories.length} categories, ${products.length} products, ${variants.length} variants`);

  const coupons: CouponInsert[] = [
    { code: "CELESTIAL10", type: "percent", value: 10, min_order: 1000, usage_limit: 100, is_active: true },
    { code: "WELCOME250", type: "fixed", value: 250, min_order: 2000, usage_limit: 50, is_active: true },
    { code: "VIP15", type: "percent", value: 15, min_order: 5000, usage_limit: 25, is_active: true }
  ];

  unwrap(await admin.from("coupons").upsert(coupons, { onConflict: "code" }).select("id"));

  const existingZones = unwrap(await admin.from("shipping_zones").select("id, name"));
  const zoneMap = new Map(existingZones.map((zone) => [zone.name, zone.id]));

  async function ensureZone(name: string, regions: string[], sortOrder: number): Promise<string> {
    const existing = zoneMap.get(name);
    if (existing) {
      return existing;
    }
    const created = unwrap(
      await admin
        .from("shipping_zones")
        .insert({ name, regions, sort_order: sortOrder })
        .select("id")
        .single()
    );
    zoneMap.set(name, created.id);
    return created.id;
  }

  const domesticZone = await ensureZone("Domestic — United States", ["US", "USA", "UNITED STATES"], 1);
  const internationalZone = await ensureZone("International", ["CA", "GB", "FR", "AU", "DE"], 2);

  const existingRates = unwrap(await admin.from("shipping_rates").select("id, zone_id, name"));
  const rateKeys = new Set(existingRates.map((rate) => `${rate.zone_id}:${rate.name}`));

  const rates = [
    { zone_id: domesticZone, name: "Complimentary Insured Shipping", flat_fee: 0, free_shipping_threshold: 0, estimated_days: "5-7 business days" },
    { zone_id: internationalZone, name: "International Insured Shipping", flat_fee: 150, free_shipping_threshold: 5000, estimated_days: "10-14 business days" }
  ];

  for (const rate of rates) {
    if (!rateKeys.has(`${rate.zone_id}:${rate.name}`)) {
      unwrap(await admin.from("shipping_rates").insert(rate).select("id"));
    }
  }

  unwrap(
    await admin.from("store_settings").upsert(
      {
        id: true,
        store_name: "MIKACHARMS",
        contact_email: "[PLACEHOLDER]@mikacharms.example",
        contact_phone: null,
        currency: "USD",
        tax_rate: 0,
        cod_enabled: true
      },
      { onConflict: "id" }
    ).select("id")
  );
  console.log("Seeded coupons, shipping zones/rates, and store settings");

  const sampleEmail = "demo.customer@example.com";
  const existingOrders = unwrap(
    await admin.from("orders").select("id").eq("email", sampleEmail)
  );
  const sampleStatuses = [
    { order_status: "pending" as const, payment_status: "pending" as const },
    { order_status: "confirmed" as const, payment_status: "paid" as const },
    { order_status: "delivered" as const, payment_status: "paid" as const }
  ];

  for (let index = existingOrders.length; index < sampleStatuses.length; index += 1) {
    const sessionHash = createHash("sha256").update(`seed-cart-${index + 1}`).digest("hex");
    const idempotencyKey = seedIdempotencyKeys[index];
    if (!idempotencyKey) {
      throw new Error(`Missing seed idempotency key for order ${index + 1}`);
    }

    unwrap(await admin.from("carts").delete().eq("session_id", sessionHash).select("id"));

    const cart = unwrap(
      await admin.from("carts").insert({ session_id: sessionHash }).select("id").single()
    );

    const firstSlug = index === 1 ? "astral-nocturne-royal-sapphire-ring" : "celestial-radiance-solitaire-ring";
    const secondSlug = index === 2 ? "starlight-diamond-tennis-bracelet" : "etoile-diamond-pave-eternity-band";

    unwrap(
      await admin.from("cart_items").insert([
        { cart_id: cart.id, product_id: productId(firstSlug), quantity: 1 },
        { cart_id: cart.id, product_id: productId(secondSlug), quantity: 1 }
      ]).select("id")
    );

    const placed = unwrap(
      await admin.rpc("place_order", {
        p_session_id_hash: sessionHash,
        p_idempotency_key: idempotencyKey,
        p_email: sampleEmail,
        p_phone: "+1 212 555 0142",
        p_shipping_address: address,
        p_shipping_method: "Complimentary Insured Shipping",
        p_payment_method: "cod",
        p_notes: `Seeded sample order ${index + 1}`
      })
    );
    const orderId = placed[0]?.order_id;
    if (!orderId) {
      throw new Error("place_order did not return an order id");
    }

    const status = sampleStatuses[index];
    if (!status) {
      throw new Error(`Missing seed status for order ${index + 1}`);
    }

    unwrap(
      await admin
        .from("orders")
        .update(status)
        .eq("id", orderId)
        .select("id")
    );

    unwrap(
      await admin.from("order_events").insert({
        order_id: orderId,
        order_status: status.order_status,
        payment_status: status.payment_status,
        note: "Seeded sample order"
      }).select("id")
    );
  }

  const finalOrders = unwrap(await admin.from("orders").select("id").eq("email", sampleEmail));
  console.log(`Seeded ${finalOrders.length} sample orders`);
  console.log("Seed complete");
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`Seed failed: ${message}`);
  process.exitCode = 1;
});
