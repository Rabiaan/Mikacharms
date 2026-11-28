export interface SiteLink {
  label: string;
  href: string;
}

export interface SocialLink {
  label: string;
  href: string;
  icon: "facebook" | "instagram" | "pinterest";
}

export interface CategoryLink extends SiteLink {
  slug: string;
  image: string;
  alt: string;
}

const routes = {
  home: "/",
  shop: "/shop",
  search: "/search",
  cart: "/cart",
  wishlist: "/wishlist",
  checkout: "/checkout",
  trackOrder: "/track-order",
  orderSuccess: "/order/success",
  login: "/login",
  signup: "/signup",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  account: "/account",
  accountOrders: "/account/orders",
  accountAddresses: "/account/addresses",
  about: "/about",
  contact: "/contact",
  faq: "/faq",
  shippingReturns: "/shipping-returns",
  privacy: "/privacy",
  terms: "/terms",
  materialsCare: "/materials-care",
  admin: "/admin"
} as const;

const categoryLinks: CategoryLink[] = [
  {
    label: "Rings",
    slug: "rings",
    href: "/collections/rings",
    image: "/assets/images/mikucharms_rings_stone_pedestal.webp",
    alt: "Solitaire diamond gold ring balanced on stacked white stones"
  },
  {
    label: "Earrings",
    slug: "earrings",
    href: "/collections/earrings",
    image: "/assets/images/mikucharms_earrings_stone_pedestal.webp",
    alt: "Twisted gold hoop earrings resting on smooth stacked white stones"
  },
  {
    label: "Necklaces",
    slug: "necklaces",
    href: "/collections/necklaces",
    image: "/assets/images/mikucharms_necklace_stone_pedestal.webp",
    alt: "Graduated diamond necklace draped over a smooth white stone"
  },
  {
    label: "Bracelets",
    slug: "bracelets",
    href: "/collections/bracelets",
    image: "/assets/images/mikucharms_bracelet_stone_pedestal.webp",
    alt: "Slender gold diamond pave bangle on stacked white river stones"
  },
  {
    label: "High Jewelry",
    slug: "high-jewelry",
    href: "/collections/high-jewelry",
    image: "/assets/images/mikucharms_hero_hand.png",
    alt: "Hand adorned with high jewelry rings"
  }
];

const tickerWords = {
  display: "JEWELLERY",
  rowA: ["Rings", "Necklaces", "Earrings", "Bracelets", "New Arrivals", "Gift Ideas"],
  rowB: ["Fine Jewellery", "Everyday Pieces", "Statement Pieces", "Gemstone Rings", "Pearl Earrings", "Gold Bracelets"]
} as const;

export const siteConfig = {
  brand: {
    name: "MIKUCHARMS",
    displayName: "Mikucharms",
    title: "MIKUCHARMS | Celestial Haute Joaillerie & Fine Jewelry",
    description:
      "Discover exquisite jewelry inspired by the beauty of the heavens. Timeless high jewelry crafted for life's most precious moments.",
    email: "[PLACEHOLDER]@mikucharms.example",
    phone: "[PLACEHOLDER]",
    address: "[PLACEHOLDER]"
  },
  routes,
  navLinks: [
    { label: "Home", href: routes.home },
    { label: "Newest", href: `${routes.shop}?sort=newest` },
    { label: "About", href: routes.about },
    { label: "Shop", href: routes.shop },
    { label: "Contact", href: routes.contact }
  ] satisfies SiteLink[],
  categoryLinks,
  tickerWords,
  metalFilters: [
    { label: "All Metals", href: routes.shop },
    { label: "18K Yellow Gold", href: `${routes.shop}?metal=18k-yellow-gold` },
    { label: "18K White Gold", href: `${routes.shop}?metal=18k-white-gold` },
    { label: "Platinum 950", href: `${routes.shop}?metal=platinum-950` }
  ] satisfies SiteLink[],
  accountLinks: [
    { label: "Profile", href: routes.account },
    { label: "Orders", href: routes.accountOrders },
    { label: "Addresses", href: routes.accountAddresses },
    { label: "Sign in", href: routes.login },
    { label: "Create account", href: routes.signup }
  ] satisfies SiteLink[],
  footerLinkGroups: [
    [
      { label: "Our Story", href: routes.about },
      { label: "Materials", href: routes.materialsCare },
      { label: "Sustainability", href: routes.materialsCare },
      { label: "Shipping & Returns", href: routes.shippingReturns },
      { label: "FAQs", href: routes.faq },
      { label: "Contact Us", href: routes.contact }
    ],
    [
      { label: "Privacy Policy", href: routes.privacy },
      { label: "Terms of Service", href: routes.terms }
    ]
  ] satisfies SiteLink[][],
  socialLinks: [
    { label: "Facebook", href: "https://facebook.com", icon: "facebook" },
    { label: "Instagram", href: "https://instagram.com", icon: "instagram" },
    { label: "Pinterest", href: "https://pinterest.com", icon: "pinterest" }
  ] satisfies SocialLink[],
  utilityLinks: [
    { label: "Track order", href: routes.trackOrder },
    { label: "Wishlist", href: routes.wishlist },
    { label: "Cart", href: routes.cart }
  ] satisfies SiteLink[],
  designerLink: { label: "Designed by Framegen", href: "https://www.frame-gen.com/" } satisfies SiteLink
} as const;
