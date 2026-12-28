export type DriverRegistrationDocKey =
  | "aadhaarFront"
  | "aadhaarBack"
  | "dlFront"
  | "dlBack"
  | "selfie"
  | "rc"
  | "permit"
  | "insurance"
  | "fitness";

export interface DriverDocFieldSpec {
  key: DriverRegistrationDocKey;
  docType: string; // Firebase Storage ఫైల్ నేమ్ కోసం
  label: string;
  helper: string;
  required: boolean;
}

export const DRIVER_REGISTRATION_DOC_FIELDS: DriverDocFieldSpec[] = [
  {
    key: "aadhaarFront",
    docType: "aadhaar_front",
    label: "Aadhaar Card — Front Side",
    helper: "ఫోటో మరియు పేరు స్పష్టంగా కనిపించే ఫ్రంట్ సైడ్",
    required: true,
  },
  {
    key: "aadhaarBack",
    docType: "aadhaar_back",
    label: "Aadhaar Card — Back Side",
    helper: "అడ్రస్ మరియు QR కోడ్ స్పష్టంగా కనిపించే బ్యాక్ సైడ్",
    required: true,
  },
  {
    key: "dlFront",
    docType: "dl_front",
    label: "Driving Licence — Front Side",
    helper: "లైసెన్స్ నంబర్ మరియు ఫోటో ఉన్న ఫ్రంట్ సైడ్",
    required: true,
  },
  {
    key: "dlBack",
    docType: "dl_back",
    label: "Driving Licence — Back Side",
    helper: "వాలిడిటీ / క్లాస్ వివరాలు ఉన్న బ్యాక్ సైడ్",
    required: true,
  },
];
