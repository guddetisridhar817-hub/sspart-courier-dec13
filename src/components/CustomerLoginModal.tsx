import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { getFirestore, doc, setDoc, serverTimestamp } from "firebase/firestore";

const DEV_DIRECT_PHONE = "9491954341";
let confirmationCache = null;

export function cleanPhone10(value = "") {
  const digits = String(value).replace(/\D/g, "");
  return digits.length > 10 && digits.startsWith("91") ? digits.slice(-10) : digits;
}

export function resetRecaptchaVerifier() {
  if (window.sspartRecaptcha) {
    try {
      window.sspartRecaptcha.clear();
    } catch (_) {}
    window.sspartRecaptcha = null;
  }
}

export async function startCustomerLogin({
  name,
  phone,
  referralCode,
  onDirectDevOpen,
  onOtpSentSuccess,
  containerId = "recaptcha-container",
}) {
  const phone10 = cleanPhone10(phone);
  if (phone10.length !== 10) {
    throw new Error("దయచేసి సరైన 10 అంకెల మొబైల్ నంబర్ ఇవ్వండి.");
  }

  // డెవలపర్ నంబర్: ఎలాంటి sign-in / OTP లేకుండా డైరెక్ట్ ఓపెన్
  if (phone10 === DEV_DIRECT_PHONE) {
    if (typeof onDirectDevOpen === "function") {
      await onDirectDevOpen({
        phone: phone10,
        name: (name || "Developer").trim(),
        referralCode: (referralCode || "").trim(),
        directAccess: true,
      });
    }
    return { direct: true, phone: phone10 };
  }

  // ఏ కస్టమర్ అయినా సరే Firebase Phone Auth ద్వారా OTP పంపడం
  const auth = getAuth();
  const fullPhone = `+91${phone10}`;

  if (!window.sspartRecaptcha) {
    window.sspartRecaptcha = new RecaptchaVerifier(auth, containerId, {
      size: "invisible",
    });
  }

  const confirmation = await signInWithPhoneNumber(
    auth,
    fullPhone,
    window.sspartRecaptcha
  );
  confirmationCache = confirmation;

  if (typeof onOtpSentSuccess === "function") {
    await onOtpSentSuccess({
      phone: phone10,
      name: (name || "").trim(),
      referralCode: (referralCode || "").trim(),
    });
  }

  return { direct: false, confirmation };
}

export async function confirmCustomerOtpAndSave({
  otpCode,
  name,
  phone,
  referralCode,
}) {
  if (!confirmationCache) {
    throw new Error("ముందుగా Mobile OTP పంపండి.");
  }

  const phone10 = cleanPhone10(phone);
  const credential = await confirmationCache.confirm(String(otpCode).trim());
  const user = credential.user;

  // Firestore లో కస్టమర్ ప్రొఫైల్ సేవ్ చేయడం (అందుబాటులో ఉంటే)
  try {
    const db = getFirestore();
    await setDoc(
      doc(db, "customers", user.uid),
      {
        uid: user.uid,
        name: (name || "").trim(),
        phone: phone10,
        referralCode: (referralCode || "").trim(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (_) {
    // Firestore rules/setup తర్వాతైనా లాగిన్ ఆగకూడదు
  }

  return user;
}
