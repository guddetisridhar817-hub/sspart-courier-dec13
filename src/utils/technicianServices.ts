export type TechnicianServiceId =
  | "electrical"
  | "plumbing"
  | "ac_appliance"
  | "home_blood_sample";

export interface TechnicianServiceOption {
  id: TechnicianServiceId;
  title: string;
  subtitle: string;
  badge?: string;
  bookingFee: number; // కంపెనీకి చెల్లించే బుకింగ్ ఫీజు (ఉదా: ₹199)
  requiresVerification: "technician" | "phlebotomist";
}

export const TECHNICIAN_SERVICES: TechnicianServiceOption[] = [
  {
    id: "electrical",
    title: "Electrical & Wiring",
    subtitle: "Switches, MCB, fans & home repairs",
    bookingFee: 199,
    requiresVerification: "technician",
  },
  {
    id: "plumbing",
    title: "Plumbing",
    subtitle: "Pipes, taps, leakage & tank work",
    bookingFee: 199,
    requiresVerification: "technician",
  },
  {
    id: "ac_appliance",
    title: "Appliance & AC Care",
    subtitle: "Servicing, installation & inspection",
    bookingFee: 199,
    requiresVerification: "technician",
  },
  {
    id: "home_blood_sample",
    title: "Home blood sample collection",
    subtitle: "Doorstep sample pickup · Certified lab partner",
    badge: "NEW",
    bookingFee: 199,
    requiresVerification: "phlebotomist",
  },
];

export const TECHNICIAN_WHATSAPP_NUMBER = "919491954341";

export interface TechnicianWhatsAppBookingParams {
  orderId?: string | number;
  serviceTe: string;
  serviceEn: string;
  customerName?: string;
  phone?: string;
  address?: string;
  timeSlotLabel?: string;
  estimatedAmount?: number;
  originalAmount?: number;
  promoDiscountInr?: number;
  paymentLabel?: string;
  notes?: string;
}

export function buildTechnicianBookingWhatsAppUrl(
  params: TechnicianWhatsAppBookingParams
): string {
  const cleanOrderId =
    params.orderId !== undefined && params.orderId !== null && String(params.orderId).trim() !== ""
      ? String(params.orderId).replace(/^#?SSP-?/i, "").trim()
      : "";
  const lines: string[] = [
    "నమస్కారం S Spot Services! నా టెక్నీషియన్ బుకింగ్ వివరాలు:",
    "Hello S Spot Services! My technician booking details:",
  ];

  if (cleanOrderId) {
    lines.push(`• Order ID: #SSP-${cleanOrderId}`);
  }
  const serviceLabel =
    params.serviceTe && params.serviceEn && params.serviceTe !== params.serviceEn
      ? `${params.serviceTe} (${params.serviceEn})`
      : params.serviceTe || params.serviceEn || "Technician Service";
  lines.push(`• Service: ${serviceLabel}`);

  if (params.customerName?.trim()) {
    lines.push(`• Name: ${params.customerName.trim()}`);
  }
  if (params.phone?.trim()) {
    lines.push(`• Phone: ${params.phone.trim()}`);
  }
  if (params.address?.trim()) {
    lines.push(`• Address: ${params.address.trim()}`);
  }
  if (params.timeSlotLabel?.trim()) {
    lines.push(`• Time Slot: ${params.timeSlotLabel.trim()}`);
  }
  if (typeof params.estimatedAmount === "number" && !Number.isNaN(params.estimatedAmount)) {
    const promoPart =
      typeof params.promoDiscountInr === "number" && params.promoDiscountInr > 0
        ? ` (Orig: ₹${params.originalAmount ?? params.estimatedAmount + params.promoDiscountInr}, Promo: -₹${params.promoDiscountInr})`
        : "";
    lines.push(`• Visiting Charge: ₹${params.estimatedAmount}${promoPart}`);
  }
  if (params.paymentLabel?.trim()) {
    lines.push(`• Payment: ${params.paymentLabel.trim()}`);
  }
  if (params.notes?.trim()) {
    lines.push(`• Notes: ${params.notes.trim()}`);
  }

  return `https://wa.me/${TECHNICIAN_WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
}

export function buildTechnicianInquiryWhatsAppUrl(lang: "te" | "en"): string {
  const message =
    lang === "te"
      ? "నమస్కారం S Spot Services! నాకు టెక్నీషియన్ సర్వీస్ బుక్ చేయాలి. దయచేసి సహాయం చేయండి."
      : "Hello S Spot Services! I would like to book a technician service. Please assist me.";
  return `https://wa.me/${TECHNICIAN_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

