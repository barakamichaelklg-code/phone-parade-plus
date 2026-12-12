import type { Session, SupabaseClient, User } from "@supabase/supabase-js";
import type { Database } from "./types";

const STORAGE_KEY = "phonepay_mock_supabase_v3";

type Row = Record<string, unknown>;

interface StoredUser {
  id: string;
  email: string;
  password: string;
  user_metadata: Record<string, unknown>;
}

interface MockStore {
  users: StoredUser[];
  session: Session | null;
  tables: Record<string, Row[]>;
}

const SEED_CATEGORIES: Row[] = [
  { id: "11111111-0000-4000-8000-000000000001", name: "Smartphones", slug: "smartphones", icon: "Smartphone", parent_id: null, sort_order: 1, created_at: "2026-01-01T00:00:00Z" },
  { id: "11111111-0000-4000-8000-000000000002", name: "Tablettes", slug: "tablettes", icon: "Tablet", parent_id: null, sort_order: 2, created_at: "2026-01-01T00:00:00Z" },
  { id: "11111111-0000-4000-8000-000000000003", name: "Écouteurs & Audio", slug: "audio", icon: "Headphones", parent_id: null, sort_order: 3, created_at: "2026-01-01T00:00:00Z" },
  { id: "11111111-0000-4000-8000-000000000004", name: "Chargeurs & Câbles", slug: "chargeurs", icon: "Cable", parent_id: null, sort_order: 4, created_at: "2026-01-01T00:00:00Z" },
  { id: "11111111-0000-4000-8000-000000000005", name: "Coques & Protection", slug: "coques", icon: "Shield", parent_id: null, sort_order: 5, created_at: "2026-01-01T00:00:00Z" },
  { id: "11111111-0000-4000-8000-000000000006", name: "Montres connectées", slug: "montres", icon: "Watch", parent_id: null, sort_order: 6, created_at: "2026-01-01T00:00:00Z" },
];

const SEED_BRANDS: Row[] = [
  { id: "22222222-0000-4000-8000-000000000001", name: "Apple", slug: "apple", logo_url: null, created_at: "2026-01-01T00:00:00Z" },
  { id: "22222222-0000-4000-8000-000000000002", name: "Samsung", slug: "samsung", logo_url: null, created_at: "2026-01-01T00:00:00Z" },
  { id: "22222222-0000-4000-8000-000000000003", name: "Xiaomi", slug: "xiaomi", logo_url: null, created_at: "2026-01-01T00:00:00Z" },
  { id: "22222222-0000-4000-8000-000000000007", name: "Google", slug: "google", logo_url: null, created_at: "2026-01-01T00:00:00Z" },
  { id: "22222222-0000-4000-8000-000000000004", name: "Tecno", slug: "tecno", logo_url: null, created_at: "2026-01-01T00:00:00Z" },
  { id: "22222222-0000-4000-8000-000000000005", name: "Infinix", slug: "infinix", logo_url: null, created_at: "2026-01-01T00:00:00Z" },
  { id: "22222222-0000-4000-8000-000000000006", name: "Anker", slug: "anker", logo_url: null, created_at: "2026-01-01T00:00:00Z" },
];

const SEED_SHOPS: Row[] = [
  {
    id: "33333333-0000-4000-8000-000000000001",
    owner_id: "7cefd500-4f25-447a-b597-5013b9b9688c",
    name: "Mobile Store Abidjan",
    slug: "mobile-store-abidjan",
    description: "Spécialiste des smartphones neufs et reconditionnés avec garantie 12 mois.",
    phone: "+225 07 00 00 00",
    email: "contact@mobilestore.ci",
    address: "Plateau, Rue du Commerce",
    city: "Abidjan",
    country: "Côte d'Ivoire",
    status: "active",
    rating: 4.7,
    logo_url: null,
    banner_url: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "33333333-0000-4000-8000-000000000002",
    owner_id: "7cefd500-4f25-447a-b597-5013b9b9688c",
    name: "TechAccess Dakar",
    slug: "techaccess-dakar",
    description: "Accessoires premium : audio, chargeurs, protection et montres connectées.",
    phone: "+221 77 000 00 00",
    email: "hello@techaccess.sn",
    address: "Plateau, Avenue Pompidou",
    city: "Dakar",
    country: "Sénégal",
    status: "active",
    rating: 4.5,
    logo_url: null,
    banner_url: null,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const SEED_PRODUCTS: Row[] = [
  {
    id: "44444444-0000-4000-8000-000000000001",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000001",
    title: "iPhone 15 Pro Max 256 Go",
    slug: "iphone-15-pro-max-256",
    description: 'Écran Super Retina XDR 6,7", puce A17 Pro, châssis titane, triple capteur 48 Mpx avec OIS, téléobjectif 5x, ultra grand-angle et vidéo 4K ProRes.',
    price: 899000,
    compare_at_price: 999000,
    currency: "XOF",
    stock: 12,
    color: "Titane naturel",
    memory: "256 Go",
    ram: "8 Go",
    cpu: "Apple A17 Pro (3 nm)",
    camera_mp: 48,
    camera_specs: "48 Mpx · Triple capteur OIS · Zoom 5x",
    camera_features: ["ois", "telephoto", "ultrawide", "video_4k"],
    screen: '6,7" Super Retina XDR 120 Hz',
    battery: "4422 mAh · MagSafe 27W",
    warranty_months: 12,
    is_active: true,
    is_featured: true,
    rating: 4.9,
    sales_count: 42,
    sku: "APP-15PM-256",
    dimensions: "159.9 × 76.7 × 8.25 mm",
    weight_g: 221,
    video_url: null,
    views_count: 340,
    created_at: "2026-01-12T00:00:00Z",
    updated_at: "2026-01-12T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000002",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000002",
    title: "Samsung Galaxy S24 Ultra",
    slug: "samsung-galaxy-s24-ultra",
    description: 'S Pen intégré, Snapdragon 8 Gen 3, capteur principal 200 Mpx OIS, zoom 100x, ultra grand-angle 12 Mpx, vidéo 8K, écran Dynamic AMOLED 2X 6,8".',
    price: 849000,
    compare_at_price: 929000,
    currency: "XOF",
    stock: 9,
    color: "Noir titane",
    memory: "512 Go",
    ram: "12 Go",
    cpu: "Snapdragon 8 Gen 3",
    camera_mp: 200,
    camera_specs: "200 Mpx · Quad capteur OIS · Zoom 100x",
    camera_features: ["ois", "telephoto", "ultrawide", "video_4k"],
    screen: '6,8" Dynamic AMOLED 2X 120 Hz',
    battery: "5000 mAh · Charge rapide 45W",
    warranty_months: 24,
    is_active: true,
    is_featured: true,
    rating: 4.8,
    sales_count: 31,
    sku: "SAM-S24U-512",
    dimensions: "162.3 × 79.0 × 8.6 mm",
    weight_g: 232,
    video_url: null,
    views_count: 280,
    created_at: "2026-01-11T00:00:00Z",
    updated_at: "2026-01-11T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000013",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000003",
    title: "Xiaomi 14 Ultra Leica",
    slug: "xiaomi-14-ultra",
    description: "Snapdragon 8 Gen 3, optiques Leica Summilux 50 Mpx capteur 1 pouce, OIS, double téléobjectif, ultra grand-angle et vidéo 8K.",
    price: 699000,
    compare_at_price: 769000,
    currency: "XOF",
    stock: 6,
    color: "Noir obsidienne",
    memory: "512 Go",
    ram: "16 Go",
    cpu: "Snapdragon 8 Gen 3",
    camera_mp: 50,
    camera_specs: "50 Mpx Leica 1\" · OIS · Double téléobjectif",
    camera_features: ["ois", "telephoto", "ultrawide", "video_4k", "selfie_32"],
    screen: '6,73" LTPO AMOLED 120 Hz',
    battery: "5000 mAh · Charge HyperCharge 90W",
    warranty_months: 12,
    is_active: true,
    is_featured: true,
    rating: 4.9,
    sales_count: 19,
    sku: "XIA-14U-512",
    dimensions: "161.4 × 75.3 × 9.2 mm",
    weight_g: 220,
    video_url: null,
    views_count: 215,
    created_at: "2026-01-11T12:00:00Z",
    updated_at: "2026-01-11T12:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000014",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000007",
    title: "Google Pixel 8 Pro",
    slug: "google-pixel-8-pro",
    description: "Photographie computationnelle Google Tensor G3, capteur 50 Mpx OIS, téléobjectif 5x, ultra grand-angle 48 Mpx et vidéo 4K HDR.",
    price: 549000,
    compare_at_price: 599000,
    currency: "XOF",
    stock: 11,
    color: "Bleu azur",
    memory: "256 Go",
    ram: "12 Go",
    cpu: "Google Tensor G3",
    camera_mp: 50,
    camera_specs: "50 Mpx · OIS · Téléobjectif 5x",
    camera_features: ["ois", "telephoto", "ultrawide", "video_4k"],
    screen: '6,7" Super Actua OLED 120 Hz',
    battery: "5050 mAh · Charge 30W",
    warranty_months: 12,
    is_active: true,
    is_featured: true,
    rating: 4.7,
    sales_count: 27,
    sku: "GOG-P8P-256",
    dimensions: "162.6 × 76.5 × 8.8 mm",
    weight_g: 213,
    video_url: null,
    views_count: 245,
    created_at: "2026-01-10T18:00:00Z",
    updated_at: "2026-01-10T18:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000015",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000001",
    title: "iPhone 14 128 Go",
    slug: "iphone-14-128",
    description: "Puce A15 Bionic, double capteur 12 Mpx avec stabilisation optique, ultra grand-angle, mode Action 4K.",
    price: 449000,
    compare_at_price: 499000,
    currency: "XOF",
    stock: 18,
    color: "Argent / Bleu",
    memory: "128 Go",
    ram: "6 Go",
    cpu: "Apple A15 Bionic",
    camera_mp: 12,
    camera_specs: "12 Mpx · Double capteur OIS · Vidéo 4K",
    camera_features: ["ois", "ultrawide", "video_4k"],
    screen: '6,1" Super Retina XDR 60 Hz',
    battery: "3279 mAh · MagSafe 20W",
    warranty_months: 12,
    is_active: true,
    is_featured: false,
    rating: 4.7,
    sales_count: 74,
    sku: "APP-14-128",
    dimensions: "146.7 × 71.5 × 7.8 mm",
    weight_g: 172,
    video_url: null,
    views_count: 390,
    created_at: "2026-01-10T10:00:00Z",
    updated_at: "2026-01-10T10:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000016",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000002",
    title: "Samsung Galaxy A55 5G",
    slug: "samsung-galaxy-a55-5g",
    description: "Châssis aluminium brossé, Exynos 1480 5G, capteur 50 Mpx OIS, ultra grand-angle 12 Mpx, selfie 32 Mpx et vidéo 4K.",
    price: 239000,
    compare_at_price: 269000,
    currency: "XOF",
    stock: 24,
    color: "Bleu glacé",
    memory: "256 Go",
    ram: "8 Go",
    cpu: "Exynos 1480 (5G)",
    camera_mp: 50,
    camera_specs: "50 Mpx OIS · Selfie 32 Mpx · 4K",
    camera_features: ["ois", "ultrawide", "video_4k", "selfie_32"],
    screen: '6,6" Super AMOLED 120 Hz',
    battery: "5000 mAh · Charge 25W",
    warranty_months: 24,
    is_active: true,
    is_featured: false,
    rating: 4.5,
    sales_count: 95,
    sku: "SAM-A55-256",
    dimensions: "161.1 × 77.4 × 8.2 mm",
    weight_g: 213,
    video_url: null,
    views_count: 310,
    created_at: "2026-01-10T06:00:00Z",
    updated_at: "2026-01-10T06:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000003",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000003",
    title: "Xiaomi Redmi Note 13 Pro",
    slug: "xiaomi-redmi-note-13-pro",
    description: "Snapdragon 7s Gen 2, capteur 200 Mpx OIS, ultra grand-angle 8 Mpx, charge turbo 67W, AMOLED 120 Hz.",
    price: 185000,
    compare_at_price: 215000,
    currency: "XOF",
    stock: 34,
    color: "Bleu",
    memory: "256 Go",
    ram: "8 Go",
    cpu: "Snapdragon 7s Gen 2",
    camera_mp: 200,
    camera_specs: "200 Mpx · OIS · Ultra grand-angle",
    camera_features: ["ois", "ultrawide"],
    screen: '6,67" AMOLED 120 Hz',
    battery: "5100 mAh · Charge Turbo 67W",
    warranty_months: 12,
    is_active: true,
    is_featured: true,
    rating: 4.6,
    sales_count: 120,
    sku: "XIA-RN13P-256",
    dimensions: "161.2 × 74.2 × 8.0 mm",
    weight_g: 187,
    video_url: null,
    views_count: 410,
    created_at: "2026-01-10T00:00:00Z",
    updated_at: "2026-01-10T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000004",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000004",
    title: "Tecno Camon 30",
    slug: "tecno-camon-30",
    description: "MediaTek Helio G99 Ultimate, capteur principal 50 Mpx OIS, selfie 50 Mpx autofocus, batterie 5000 mAh, charge rapide 70W.",
    price: 135000,
    compare_at_price: null,
    currency: "XOF",
    stock: 50,
    color: "Vert",
    memory: "256 Go",
    ram: "8 Go",
    cpu: "MediaTek Helio G99 Ultimate",
    camera_mp: 50,
    camera_specs: "50 Mpx OIS · Selfie 50 Mpx",
    camera_features: ["ois", "selfie_32"],
    screen: '6,78" AMOLED 120 Hz',
    battery: "5000 mAh · Charge Ultra 70W",
    warranty_months: 12,
    is_active: true,
    is_featured: false,
    rating: 4.3,
    sales_count: 88,
    sku: "TEC-C30-256",
    dimensions: "165.3 × 75.3 × 7.7 mm",
    weight_g: 199,
    video_url: null,
    views_count: 195,
    created_at: "2026-01-09T00:00:00Z",
    updated_at: "2026-01-09T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000005",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000005",
    title: "Infinix Note 40 Pro",
    slug: "infinix-note-40-pro",
    description: "MediaTek Dimensity 7020, capteur 108 Mpx OIS avec zoom sans perte 3x, selfie 32 Mpx, charge MagCharge 20W, écran AMOLED 120 Hz.",
    price: 129000,
    compare_at_price: 149000,
    currency: "XOF",
    stock: 27,
    color: "Noir",
    memory: "256 Go",
    ram: "12 Go",
    cpu: "MediaTek Dimensity 7020",
    camera_mp: 108,
    camera_specs: "108 Mpx OIS · Zoom 3x · Selfie 32 Mpx",
    camera_features: ["ois", "telephoto", "selfie_32"],
    screen: '6,78" AMOLED incurvé 120 Hz',
    battery: "5000 mAh · Charge 45W + MagCharge 20W",
    warranty_months: 12,
    is_active: true,
    is_featured: false,
    rating: 4.4,
    sales_count: 64,
    sku: "INF-N40P-256",
    dimensions: "164.3 × 74.5 × 8.1 mm",
    weight_g: 190,
    video_url: null,
    views_count: 150,
    created_at: "2026-01-08T00:00:00Z",
    updated_at: "2026-01-08T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000017",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000001",
    brand_id: "22222222-0000-4000-8000-000000000005",
    title: "Infinix Hot 40i 128 Go",
    slug: "infinix-hot-40i",
    description: "Unisoc T606, double capteur 50 Mpx IA, selfie 32 Mpx, écran 90 Hz fluide, batterie longue durée 5000 mAh.",
    price: 89000,
    compare_at_price: 99000,
    currency: "XOF",
    stock: 0,
    color: "Vert émeraude",
    memory: "128 Go",
    ram: "4 Go",
    cpu: "Unisoc T606",
    camera_mp: 50,
    camera_specs: "50 Mpx IA · Selfie 32 Mpx",
    camera_features: ["selfie_32"],
    screen: '6,56" HD+ 90 Hz',
    battery: "5000 mAh · Charge 18W",
    warranty_months: 12,
    is_active: true,
    is_featured: false,
    rating: 4.1,
    sales_count: 142,
    sku: "INF-H40I-128",
    dimensions: "163.6 × 75.6 × 8.3 mm",
    weight_g: 190,
    video_url: null,
    views_count: 260,
    created_at: "2026-01-07T14:00:00Z",
    updated_at: "2026-01-07T14:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000006",
    shop_id: "33333333-0000-4000-8000-000000000001",
    category_id: "11111111-0000-4000-8000-000000000002",
    brand_id: "22222222-0000-4000-8000-000000000001",
    title: 'iPad Air M2 11"',
    slug: "ipad-air-m2-11",
    description: "Puce M2, écran Liquid Retina, capteur 12 Mpx 4K, compatible Apple Pencil Pro.",
    price: 529000,
    compare_at_price: null,
    currency: "XOF",
    stock: 7,
    color: "Gris sidéral",
    memory: "128 Go",
    ram: "8 Go",
    camera_mp: 12,
    camera_specs: "12 Mpx · Vidéo 4K",
    camera_features: ["video_4k"],
    warranty_months: 12,
    is_active: true,
    is_featured: true,
    rating: 4.8,
    sales_count: 18,
    sku: "APP-IPADAIR-M2",
    dimensions: null,
    weight_g: 462,
    video_url: null,
    views_count: 120,
    created_at: "2026-01-07T00:00:00Z",
    updated_at: "2026-01-07T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000007",
    shop_id: "33333333-0000-4000-8000-000000000002",
    category_id: "11111111-0000-4000-8000-000000000003",
    brand_id: "22222222-0000-4000-8000-000000000001",
    title: "AirPods Pro 2 USB-C",
    slug: "airpods-pro-2-usbc",
    description: "Réduction de bruit active, audio spatial, boîtier MagSafe.",
    price: 159000,
    compare_at_price: 179000,
    currency: "XOF",
    stock: 40,
    color: "Blanc",
    memory: null,
    ram: null,
    warranty_months: 12,
    is_active: true,
    is_featured: true,
    rating: 4.7,
    sales_count: 210,
    sku: "APP-APP2-USBC",
    dimensions: null,
    weight_g: 51,
    video_url: null,
    views_count: 510,
    created_at: "2026-01-06T00:00:00Z",
    updated_at: "2026-01-06T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000008",
    shop_id: "33333333-0000-4000-8000-000000000002",
    category_id: "11111111-0000-4000-8000-000000000003",
    brand_id: "22222222-0000-4000-8000-000000000006",
    title: "Anker Soundcore Q30",
    slug: "anker-soundcore-q30",
    description: "Casque ANC hybride, 40h d'autonomie, Bluetooth 5.0.",
    price: 49000,
    compare_at_price: 59000,
    currency: "XOF",
    stock: 60,
    color: "Noir",
    memory: null,
    ram: null,
    warranty_months: 18,
    is_active: true,
    is_featured: false,
    rating: 4.5,
    sales_count: 175,
    sku: "ANK-Q30",
    dimensions: null,
    weight_g: 260,
    video_url: null,
    views_count: 240,
    created_at: "2026-01-05T00:00:00Z",
    updated_at: "2026-01-05T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000009",
    shop_id: "33333333-0000-4000-8000-000000000002",
    category_id: "11111111-0000-4000-8000-000000000004",
    brand_id: "22222222-0000-4000-8000-000000000006",
    title: "Chargeur Anker 65W GaN",
    slug: "anker-65w-gan",
    description: "3 ports USB-C/USB-A, technologie GaN compacte.",
    price: 29000,
    compare_at_price: null,
    currency: "XOF",
    stock: 80,
    color: "Blanc",
    memory: null,
    ram: null,
    warranty_months: 24,
    is_active: true,
    is_featured: false,
    rating: 4.6,
    sales_count: 320,
    sku: "ANK-65W-GAN",
    dimensions: null,
    weight_g: 112,
    video_url: null,
    views_count: 310,
    created_at: "2026-01-04T00:00:00Z",
    updated_at: "2026-01-04T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000010",
    shop_id: "33333333-0000-4000-8000-000000000002",
    category_id: "11111111-0000-4000-8000-000000000004",
    brand_id: "22222222-0000-4000-8000-000000000006",
    title: "Câble USB-C 100W tressé 2m",
    slug: "cable-usbc-100w",
    description: "Charge rapide 100W, nylon tressé haute résistance.",
    price: 9000,
    compare_at_price: 12000,
    currency: "XOF",
    stock: 150,
    color: "Gris",
    memory: null,
    ram: null,
    warranty_months: 12,
    is_active: true,
    is_featured: false,
    rating: 4.4,
    sales_count: 540,
    sku: "ANK-CABLE-100W",
    dimensions: null,
    weight_g: 45,
    video_url: null,
    views_count: 600,
    created_at: "2026-01-03T00:00:00Z",
    updated_at: "2026-01-03T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000011",
    shop_id: "33333333-0000-4000-8000-000000000002",
    category_id: "11111111-0000-4000-8000-000000000005",
    brand_id: "22222222-0000-4000-8000-000000000002",
    title: "Coque antichoc Galaxy S24",
    slug: "coque-antichoc-s24",
    description: "Protection militaire MIL-STD-810G, bords renforcés.",
    price: 7500,
    compare_at_price: null,
    currency: "XOF",
    stock: 200,
    color: "Transparent",
    memory: null,
    ram: null,
    warranty_months: 6,
    is_active: true,
    is_featured: false,
    rating: 4.2,
    sales_count: 410,
    sku: "SAM-CASE-S24",
    dimensions: null,
    weight_g: 34,
    video_url: null,
    views_count: 290,
    created_at: "2026-01-02T00:00:00Z",
    updated_at: "2026-01-02T00:00:00Z",
  },
  {
    id: "44444444-0000-4000-8000-000000000012",
    shop_id: "33333333-0000-4000-8000-000000000002",
    category_id: "11111111-0000-4000-8000-000000000006",
    brand_id: "22222222-0000-4000-8000-000000000002",
    title: "Galaxy Watch 6 Classic",
    slug: "galaxy-watch-6-classic",
    description: "Lunette rotative, suivi santé avancé, GPS intégré.",
    price: 219000,
    compare_at_price: 249000,
    currency: "XOF",
    stock: 15,
    color: "Argent",
    memory: null,
    ram: null,
    warranty_months: 24,
    is_active: true,
    is_featured: true,
    rating: 4.6,
    sales_count: 55,
    sku: "SAM-GW6C",
    dimensions: null,
    weight_g: 59,
    video_url: null,
    views_count: 175,
    created_at: "2026-01-01T00:00:00Z",
    updated_at: "2026-01-01T00:00:00Z",
  },
];

const SEED_PRODUCT_IMAGES: Row[] = [];

const SEED_REVIEWS: Row[] = [
  {
    id: "rev-1",
    product_id: "44444444-0000-4000-8000-000000000001",
    user_id: "7cefd500-4f25-447a-b597-5013b9b9688c",
    rating: 5,
    comment: "Livraison rapide à Abidjan, produit neuf scellé conforme à la description.",
    is_approved: true,
    created_at: "2026-02-01T10:00:00Z",
  },
];

const SEED_USER_ROLES: Row[] = [
  {
    id: "role-demo-vendor",
    user_id: "7cefd500-4f25-447a-b597-5013b9b9688c",
    role: "vendor",
    created_at: "2026-01-01T00:00:00Z",
  },
  {
    id: "role-demo-admin",
    user_id: "7cefd500-4f25-447a-b597-5013b9b9688c",
    role: "admin",
    created_at: "2026-01-01T00:00:00Z",
  },
];

function createInitialStore(): MockStore {
  return {
    users: [
      {
        id: "7cefd500-4f25-447a-b597-5013b9b9688c",
        email: "admin@phonepay.ci",
        password: "password123",
        user_metadata: { full_name: "Admin PHONEPAY", role: "admin" },
      },
    ],
    session: null,
    tables: {
      categories: SEED_CATEGORIES,
      brands: SEED_BRANDS,
      shops: SEED_SHOPS,
      products: SEED_PRODUCTS,
      product_images: SEED_PRODUCT_IMAGES,
      reviews: SEED_REVIEWS,
      user_roles: SEED_USER_ROLES,
      profiles: [],
      addresses: [],
      cart_items: [],
      favorites: [],
      coupons: [],
      orders: [],
      order_items: [],
      payments: [],
      chats: [],
      messages: [],
      notifications: [],
    },
  };
}

let memoryStore: MockStore | null = null;

function loadStore(): MockStore {
  if (typeof window === "undefined") {
    if (!memoryStore) memoryStore = createInitialStore();
    return memoryStore;
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as MockStore;
      if (parsed && parsed.tables && parsed.tables.products) {
        memoryStore = parsed;
        return parsed;
      }
    }
  } catch {
    // Fallback to in-memory store when iframe blocks localStorage
  }
  if (memoryStore) return memoryStore;
  const initial = createInitialStore();
  saveStore(initial);
  return initial;
}

function saveStore(store: MockStore) {
  memoryStore = store;
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    // Ignore storage write errors in restricted iframes; memoryStore keeps session active
  }
}

function makeUuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `mock-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function makeSession(user: StoredUser): Session {
  const now = Math.floor(Date.now() / 1000);
  const provider = String(user.user_metadata?.provider ?? "email");
  const supaUser: User = {
    id: user.id,
    aud: "authenticated",
    role: "authenticated",
    email: user.email,
    email_confirmed_at: new Date().toISOString(),
    phone: String(user.user_metadata?.phone ?? ""),
    confirmed_at: new Date().toISOString(),
    last_sign_in_at: new Date().toISOString(),
    app_metadata: { provider, providers: [provider] },
    user_metadata: user.user_metadata,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  };

  const payload = btoa(JSON.stringify({ sub: user.id, email: user.email, exp: now + 86400 }))
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
  const accessToken = `mock.${payload}.sig`;

  return {
    access_token: accessToken,
    refresh_token: `refresh-${user.id}`,
    expires_in: 86400,
    expires_at: now + 86400,
    token_type: "bearer",
    user: supaUser,
  };
}

function hydrateRow(table: string, row: Row, store: MockStore): Row {
  const copy: Row = { ...row };
  if (table === "products") {
    copy.product_images = (store.tables.product_images ?? [])
      .filter((img) => img.product_id === row.id)
      .sort((a, b) => Number(a.sort_order ?? 0) - Number(b.sort_order ?? 0));
    copy.shops = (store.tables.shops ?? []).find((s) => s.id === row.shop_id) ?? null;
    copy.brands = (store.tables.brands ?? []).find((b) => b.id === row.brand_id) ?? null;
    copy.categories = (store.tables.categories ?? []).find((c) => c.id === row.category_id) ?? null;
  } else if (table === "cart_items") {
    const product = (store.tables.products ?? []).find((p) => p.id === row.product_id);
    copy.products = product ? hydrateRow("products", product, store) : null;
  }
  return copy;
}

class MockQueryBuilder {
  private table: string;
  private op: "select" | "insert" | "update" | "delete" = "select";
  private payload: Row | Row[] | null = null;
  private filters: Array<(row: Row) => boolean> = [];
  private orderBy: { col: string; ascending: boolean; nullsFirst?: boolean } | null = null;
  private limitCount: number | null = null;
  private returnMode: "many" | "single" | "maybeSingle" = "many";
  private shouldReturn = false;

  constructor(table: string) {
    this.table = table;
  }

  select(_columns?: string) {
    if (this.op === "select") {
      this.shouldReturn = true;
    } else {
      this.shouldReturn = true;
    }
    return this;
  }

  insert(values: Row | Row[]) {
    this.op = "insert";
    this.payload = values;
    return this;
  }

  update(values: Row) {
    this.op = "update";
    this.payload = values;
    return this;
  }

  delete() {
    this.op = "delete";
    return this;
  }

  eq(col: string, val: unknown) {
    this.filters.push((r) => r[col] === val);
    return this;
  }

  neq(col: string, val: unknown) {
    this.filters.push((r) => r[col] !== val);
    return this;
  }

  gt(col: string, val: unknown) {
    this.filters.push((r) => Number(r[col]) > Number(val));
    return this;
  }

  gte(col: string, val: unknown) {
    this.filters.push((r) => Number(r[col]) >= Number(val));
    return this;
  }

  lt(col: string, val: unknown) {
    this.filters.push((r) => Number(r[col]) < Number(val));
    return this;
  }

  lte(col: string, val: unknown) {
    this.filters.push((r) => Number(r[col]) <= Number(val));
    return this;
  }

  ilike(col: string, pattern: string) {
    const needle = pattern.replace(/%/g, "").toLowerCase();
    this.filters.push((r) => String(r[col] ?? "").toLowerCase().includes(needle));
    return this;
  }

  in(col: string, vals: unknown[]) {
    this.filters.push((r) => vals.includes(r[col]));
    return this;
  }

  order(col: string, opts?: { ascending?: boolean; nullsFirst?: boolean }) {
    this.orderBy = { col, ascending: opts?.ascending ?? true, nullsFirst: opts?.nullsFirst };
    return this;
  }

  limit(n: number) {
    this.limitCount = n;
    return this;
  }

  single() {
    this.returnMode = "single";
    return this;
  }

  maybeSingle() {
    this.returnMode = "maybeSingle";
    return this;
  }

  private execute(): { data: unknown; error: { message: string } | null } {
    const store = loadStore();
    const rows = store.tables[this.table] ?? [];
    const matches = (r: Row) => this.filters.every((fn) => fn(r));

    if (this.op === "insert") {
      const incoming = Array.isArray(this.payload) ? this.payload : this.payload ? [this.payload] : [];
      const inserted = incoming.map((item) => ({
        id: makeUuid(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
        saved_for_later: false,
        status: this.table === "orders" ? "pending" : undefined,
        ...item,
      }));
      store.tables[this.table] = [...rows, ...inserted];
      saveStore(store);

      const hydrated = inserted.map((r) => hydrateRow(this.table, r, store));
      if (this.returnMode === "single") return { data: hydrated[0] ?? null, error: null };
      if (this.returnMode === "maybeSingle") return { data: hydrated[0] ?? null, error: null };
      return { data: this.shouldReturn ? hydrated : null, error: null };
    }

    if (this.op === "update") {
      const patch = (this.payload as Row) ?? {};
      const updated: Row[] = [];
      store.tables[this.table] = rows.map((r) => {
        if (!matches(r)) return r;
        const next = { ...r, ...patch, updated_at: new Date().toISOString() };
        updated.push(next);
        return next;
      });
      saveStore(store);
      const hydrated = updated.map((r) => hydrateRow(this.table, r, store));
      if (this.returnMode === "single" || this.returnMode === "maybeSingle") {
        return { data: hydrated[0] ?? null, error: null };
      }
      return { data: this.shouldReturn ? hydrated : null, error: null };
    }

    if (this.op === "delete") {
      const removed = rows.filter(matches);
      store.tables[this.table] = rows.filter((r) => !matches(r));
      saveStore(store);
      return { data: this.shouldReturn ? removed : null, error: null };
    }

    let result = rows.filter(matches).map((r) => hydrateRow(this.table, r, store));

    if (this.orderBy) {
      const { col, ascending } = this.orderBy;
      result.sort((a, b) => {
        const va = a[col];
        const vb = b[col];
        if (va == null && vb == null) return 0;
        if (va == null) return 1;
        if (vb == null) return -1;
        if (typeof va === "number" && typeof vb === "number") {
          return ascending ? va - vb : vb - va;
        }
        return ascending
          ? String(va).localeCompare(String(vb))
          : String(vb).localeCompare(String(va));
      });
    }

    if (this.limitCount !== null) {
      result = result.slice(0, this.limitCount);
    }

    if (this.returnMode === "single") {
      if (!result[0]) return { data: null, error: { message: "Row not found" } };
      return { data: result[0], error: null };
    }
    if (this.returnMode === "maybeSingle") {
      return { data: result[0] ?? null, error: null };
    }
    return { data: result, error: null };
  }

  then<TResult1 = { data: unknown; error: { message: string } | null }, TResult2 = never>(
    onfulfilled?: ((value: { data: unknown; error: { message: string } | null }) => TResult1 | PromiseLike<TResult1>) | null,
    onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null,
  ): Promise<TResult1 | TResult2> {
    return Promise.resolve(this.execute()).then(onfulfilled, onrejected);
  }
}

type AuthListener = (event: string, session: Session | null) => void;
const listeners = new Set<AuthListener>();

function notifyAuth(event: string, session: Session | null) {
  for (const cb of listeners) {
    try {
      cb(event, session);
    } catch {
      // Ignore listener errors
    }
  }
}

export function createMockSupabaseClient(): SupabaseClient<Database> {
  const client = {
    from: (table: string) => new MockQueryBuilder(table),
    auth: {
      async getSession() {
        const store = loadStore();
        return { data: { session: store.session }, error: null };
      },
      async getUser() {
        const store = loadStore();
        return { data: { user: store.session?.user ?? null }, error: null };
      },
      async getClaims() {
        const store = loadStore();
        if (!store.session?.user) return { data: null, error: { message: "No session" } };
        return {
          data: { claims: { sub: store.session.user.id, email: store.session.user.email } },
          error: null,
        };
      },
      async signInWithPassword({ email, password }: { email: string; password: string }) {
        const store = loadStore();
        const found = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
        if (!found || found.password !== password) {
          return { data: { user: null, session: null }, error: { message: "Email ou mot de passe incorrect" } };
        }
        const session = makeSession(found);
        store.session = session;
        saveStore(store);
        notifyAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async signUp({
        email,
        password,
        options,
      }: {
        email: string;
        password: string;
        options?: { data?: Record<string, unknown> };
      }) {
        const store = loadStore();
        const existing = store.users.find((u) => u.email.toLowerCase() === email.toLowerCase());
        if (existing) {
          return { data: { user: null, session: null }, error: { message: "Un compte existe déjà avec cet email" } };
        }
        const id = makeUuid();
        const role = String(options?.data?.role ?? "client");
        const newUser: StoredUser = {
          id,
          email,
          password,
          user_metadata: options?.data ?? {},
        };
        store.users.push(newUser);
        store.tables.profiles.push({
          id,
          full_name: options?.data?.full_name ?? null,
          phone: options?.data?.phone ?? null,
          avatar_url: null,
          language: "fr",
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        });
        store.tables.user_roles.push({
          id: makeUuid(),
          user_id: id,
          role,
          created_at: new Date().toISOString(),
        });
        const session = makeSession(newUser);
        store.session = session;
        saveStore(store);
        notifyAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async setSession(tokens: { access_token: string; refresh_token: string }) {
        const store = loadStore();
        const demoUser = store.users[0] ?? createInitialStore().users[0];
        const session = { ...makeSession(demoUser), ...tokens };
        store.session = session;
        saveStore(store);
        notifyAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async signInDemoGoogle(opts?: { email?: string; fullName?: string; role?: "client" | "vendor" }) {
        const store = loadStore();
        const email = (opts?.email ?? "client@phonepay.ci").trim().toLowerCase();
        const role = opts?.role ?? "client";
        const fullName = (opts?.fullName ?? (email.split("@")[0] || "Utilisateur Google")).trim();
        let user = store.users.find((u) => u.email.toLowerCase() === email);
        if (!user) {
          user = {
            id: makeUuid(),
            email,
            password: "google-oauth-demo",
            user_metadata: { full_name: fullName, role, provider: "google" },
          };
          store.users.push(user);
          store.tables.profiles.push({
            id: user.id,
            full_name: fullName,
            phone: null,
            avatar_url: null,
            language: "fr",
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          });
          store.tables.user_roles.push({
            id: makeUuid(),
            user_id: user.id,
            role,
            created_at: new Date().toISOString(),
          });
        } else {
          user.user_metadata = {
            ...user.user_metadata,
            full_name: fullName || user.user_metadata.full_name,
            provider: "google",
          };
          const hasRequestedRole = store.tables.user_roles.some(
            (r) => r.user_id === user!.id && r.role === role,
          );
          if (!hasRequestedRole) {
            store.tables.user_roles.push({
              id: makeUuid(),
              user_id: user.id,
              role,
              created_at: new Date().toISOString(),
            });
          }
        }
        const session = makeSession(user);
        store.session = session;
        saveStore(store);
        notifyAuth("SIGNED_IN", session);
        return { data: { user: session.user, session }, error: null };
      },
      async signOut() {
        const store = loadStore();
        store.session = null;
        saveStore(store);
        notifyAuth("SIGNED_OUT", null);
        return { error: null };
      },
      onAuthStateChange(callback: AuthListener) {
        listeners.add(callback);
        return {
          data: {
            subscription: {
              unsubscribe: () => {
                listeners.delete(callback);
              },
            },
          },
        };
      },
    },
  };

  return client as unknown as SupabaseClient<Database>;
}
