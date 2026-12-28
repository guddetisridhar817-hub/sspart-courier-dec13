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
