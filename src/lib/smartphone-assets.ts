import phoneTitaniumPro from "@/assets/images/phone_titanium_pro_1797112642581.jpg";
import phoneUltraStylus from "@/assets/images/phone_ultra_stylus_1797112643054.jpg";
import phoneBlueCamera from "@/assets/images/phone_blue_camera_1797112644850.jpg";
import phoneEmeraldSlim from "@/assets/images/phone_emerald_slim_1797112646278.jpg";
import phoneObsidianCurved from "@/assets/images/phone_obsidian_curved_1797112643895.jpg";
import phoneSilverMidrange from "@/assets/images/phone_silver_midrange_1797112644035.jpg";

export const SMARTPHONE_IMAGES = {
  titaniumPro: phoneTitaniumPro,
  ultraStylus: phoneUltraStylus,
  blueCamera: phoneBlueCamera,
  emeraldSlim: phoneEmeraldSlim,
  obsidianCurved: phoneObsidianCurved,
  silverMidrange: phoneSilverMidrange,
} as const;

export const SLUG_IMAGE_FALLBACK: Record<string, string> = {
  "iphone-15-pro-max-256": phoneTitaniumPro,
  "iphone-14-128": phoneSilverMidrange,
  "samsung-galaxy-s24-ultra": phoneUltraStylus,
  "samsung-galaxy-a55-5g": phoneSilverMidrange,
  "xiaomi-14-ultra": phoneObsidianCurved,
  "xiaomi-redmi-note-13-pro": phoneBlueCamera,
  "google-pixel-8-pro": phoneBlueCamera,
  "tecno-camon-30": phoneEmeraldSlim,
  "infinix-note-40-pro": phoneObsidianCurved,
  "infinix-hot-40i": phoneEmeraldSlim,
};

export type CameraFeature =
  | "ois"
  | "telephoto"
  | "ultrawide"
  | "video_4k"
  | "selfie_32";

export const CAMERA_FEATURE_LABELS: Record<CameraFeature, string> = {
  ois: "Stabilisation optique (OIS)",
  telephoto: "Téléobjectif / Zoom optique",
  ultrawide: "Ultra grand-angle",
  video_4k: "Vidéo 4K / 8K",
  selfie_32: "Selfie 32+ Mpx",
};

export interface NormalizedPhoneSpecs {
  ramGb: number | null;
  ramLabel: string | null;
  cpuLabel: string | null;
  cameraMp: number | null;
  cameraLabel: string | null;
  cameraFeatures: CameraFeature[];
  storageLabel: string | null;
  screenLabel: string | null;
  batteryMah: number | null;
  batteryLabel: string | null;
  weightLabel: string | null;
  warrantyLabel: string | null;
}

function inferCpuFromText(text: string): string | null {
  const patterns = [
    /(Apple\s+A\d+\s*(?:Pro|Bionic)?)/i,
    /(?:puce\s+)(A\d+\s*(?:Pro|Bionic)?|M\d+(?:\s+Pro)?)/i,
    /(Snapdragon\s+[A-Za-z0-9+\s]+?(?:Gen\s*\d)?)(?=[,.;\n]|$)/i,
    /(Google\s+Tensor\s+G\d+)/i,
    /(Exynos\s+\d+)/i,
    /(MediaTek\s+(?:Dimensity|Helio)\s+[A-Za-z0-9\s]+?)(?=[,.;\n]|$)/i,
    /(Dimensity\s+\d+|Helio\s+G\d+(?:\s+Ultimate)?)/i,
    /(Unisoc\s+[A-Za-z0-9]+)/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m?.[1]) return m[1].trim();
  }
  return null;
}

export function extractPhoneSpecs(product: {
  ram?: string | null;
  memory?: string | null;
  description?: string | null;
  cpu?: string | null;
  camera_mp?: number | null;
  camera_specs?: string | null;
  camera_features?: string[] | null;
  screen?: string | null;
  battery?: string | null;
  weight_g?: number | null;
  warranty_months?: number | null;
}): NormalizedPhoneSpecs {
  let ramGb: number | null = null;
  if (product.ram) {
    const m = product.ram.match(/(\d+)/);
    if (m) ramGb = Number(m[1]);
  }
  const ramLabel = ramGb ? `${ramGb} Go` : product.ram ?? null;

  const cpuLabel = product.cpu ?? inferCpuFromText(product.description ?? "");

  let cameraMp: number | null = typeof product.camera_mp === "number" ? product.camera_mp : null;
  if (cameraMp === null) {
    const source = `${product.camera_specs ?? ""} ${product.description ?? ""}`;
    const mpMatch = source.match(/(\d+)\s*(?:Mpx|MP)/i);
    if (mpMatch) cameraMp = Number(mpMatch[1]);
  }

  const cameraFeatures: CameraFeature[] = Array.isArray(product.camera_features)
    ? (product.camera_features.filter((f): f is CameraFeature => f in CAMERA_FEATURE_LABELS))
    : [];

  if (cameraFeatures.length === 0) {
    const text = `${product.camera_specs ?? ""} ${product.description ?? ""}`.toLowerCase();
    if (text.includes("ois") || text.includes("stabilis")) cameraFeatures.push("ois");
    if (text.includes("téléobjectif") || text.includes("telephoto") || text.includes("zoom")) {
      cameraFeatures.push("telephoto");
    }
    if (text.includes("grand-angle") || text.includes("ultra-wide")) {
      cameraFeatures.push("ultrawide");
    }
    if (text.includes("4k") || text.includes("8k") || text.includes("prores")) {
      cameraFeatures.push("video_4k");
    }
    if (/selfie\s*(32|50)\s*mpx/i.test(text)) {
      cameraFeatures.push("selfie_32");
    }
  }

  const cameraLabel =
    product.camera_specs ??
    (cameraMp ? `${cameraMp} Mpx` : null);

  let batteryLabel = product.battery ?? null;
  if (!batteryLabel && product.description) {
    const batMatch = product.description.match(/(\d{4}\s*mAh)/i);
    if (batMatch) batteryLabel = batMatch[1];
  }
  let batteryMah: number | null = null;
  if (batteryLabel) {
    const m = batteryLabel.match(/(\d{4,5})\s*mAh/i);
    if (m) batteryMah = Number(m[1]);
  }

  const weightLabel =
    typeof product.weight_g === "number" && product.weight_g > 0 ? `${product.weight_g} g` : null;
  const warrantyLabel =
    typeof product.warranty_months === "number" && product.warranty_months > 0
      ? `${product.warranty_months} mois`
      : null;

  return {
    ramGb,
    ramLabel,
    cpuLabel,
    cameraMp,
    cameraLabel,
    cameraFeatures,
    storageLabel: product.memory ?? null,
    screenLabel: product.screen ?? null,
    batteryMah,
    batteryLabel,
    weightLabel,
    warrantyLabel,
  };
}
