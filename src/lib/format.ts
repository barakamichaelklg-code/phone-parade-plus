export type DisplayCurrency = "CDF" | "USD";

// Reference exchange rates relative to 1 USD
const USD_PER_UNIT: Record<string, number> = {
  USD: 1,
  CDF: 1 / 2850,
  XOF: 1 / 600,
  EUR: 1.08,
};

function normalizeRawCurrency(code?: string | null): "USD" | "CDF" | "XOF" | "EUR" {
  const upper = (code ?? "").trim().toUpperCase();
  if (upper === "USD" || upper === "$") return "USD";
  if (upper === "EUR" || upper === "€") return "EUR";
  if (upper === "XOF" || upper === "FCFA" || upper === "CFA") return "XOF";
  return "CDF";
}

export function normalizeDisplayCurrency(code?: string | null): DisplayCurrency {
  return normalizeRawCurrency(code) === "USD" ? "USD" : "CDF";
}

export function convertCurrency(
  amount: number,
  fromCurrency = "CDF",
  toCurrency: DisplayCurrency = "CDF",
): number {
  const src = normalizeRawCurrency(fromCurrency);
  if (src === toCurrency) return amount;
  const usdValue = amount * (USD_PER_UNIT[src] ?? USD_PER_UNIT.CDF);
  if (toCurrency === "USD") return usdValue;
  return usdValue * 2850;
}

export function formatCurrencyAmount(amount: number, currency: DisplayCurrency): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  if (currency === "USD") {
    const useDecimals = Math.abs(safe - Math.round(safe)) >= 0.01;
    const rounded = useDecimals ? Math.round(safe * 100) / 100 : Math.round(safe);
    const formatted = new Intl.NumberFormat("fr-FR", {
      minimumFractionDigits: useDecimals ? 2 : 0,
      maximumFractionDigits: useDecimals ? 2 : 0,
    }).format(rounded);
    return `${formatted} $`;
  }
  const formatted = new Intl.NumberFormat("fr-FR", {
    maximumFractionDigits: 0,
  }).format(Math.round(safe));
  return `${formatted} FC`;
}

export function formatPrice(
  amount: number,
  sourceCurrency = "CDF",
  targetCurrency?: DisplayCurrency,
): string {
  const target = targetCurrency ?? normalizeDisplayCurrency(sourceCurrency);
  const converted = convertCurrency(amount, sourceCurrency, target);
  return formatCurrencyAmount(converted, target);
}

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("fr-FR", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(new Date(value));
}

export const ORDER_STATUS_LABELS: Record<string, string> = {
  pending: "En attente",
  confirmed: "Confirmée",
  processing: "En préparation",
  shipped: "Expédiée",
  delivered: "Livrée",
  cancelled: "Annulée",
  refunded: "Remboursée",
};

export const PAYMENT_METHOD_LABELS: Record<string, string> = {
  mobile_money: "Mobile Money",
  orange_money: "Orange Money",
  airtel_money: "Airtel Money",
  mpesa: "M-Pesa",
  visa: "Carte Visa",
  mastercard: "Mastercard",
  paypal: "PayPal",
  stripe: "Stripe",
  cash_on_delivery: "Paiement à la livraison",
};
