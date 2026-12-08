import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import * as OTPAuth from "otpauth";
import QRCode from "qrcode";

// Autentificare în doi pași cu TOTP (RFC 6238): aceleași coduri de 6 cifre, care se schimbă
// la 30 de secunde, ca în Google Authenticator sau Microsoft Authenticator.

const EMITENT = "GymLog";

function totp(secretBase32, eticheta = "") {
  return new OTPAuth.TOTP({
    issuer: EMITENT,
    label: eticheta,
    algorithm: "SHA1",
    digits: 6,
    period: 30,
    secret: OTPAuth.Secret.fromBase32(secretBase32),
  });
}

// Un secret nou + adresa otpauth:// și codul QR pe care le scanează aplicația
export async function secretNou(eticheta) {
  const secret = new OTPAuth.Secret({ size: 20 }).base32;
  const otpauth = totp(secret, eticheta).toString();
  const qr = await QRCode.toDataURL(otpauth, { margin: 1, width: 220 });
  return { secret, otpauth, qr };
}

// Codul de 6 cifre este corect? Se acceptă și codul de dinainte / de după (ceasuri decalate)
export function codCorect(secretBase32, cod) {
  const curat = String(cod ?? "").replace(/\s/g, "");
  if (!/^\d{6}$/.test(curat)) return false;
  return totp(secretBase32).validate({ token: curat, window: 1 }) !== null;
}

// Codurile de rezervă: 8 coduri de forma abcd-1234, afișate o singură dată
export function coduriRecuperareNoi(cate = 8) {
  return Array.from({ length: cate }, () => {
    const hex = crypto.randomBytes(4).toString("hex");
    return `${hex.slice(0, 4)}-${hex.slice(4)}`;
  });
}

export function hashCod(cod) {
  return bcrypt.hash(cod, 10);
}

// Un cod de rezervă scris de utilizator: litere mici, fără spații
export function normalizeazaCodRecuperare(cod) {
  return String(cod ?? "").trim().toLowerCase().replace(/\s/g, "");
}
