
// This is a very simple in-memory store for OTPs.
// In a production environment, you would want to use a more robust solution like Redis or a database.
const otpStore = new Map<string, { otp: string; timestamp: number }>();

const OTP_EXPIRY_MS = 5 * 60 * 1000; // 5 minutes

export function setOtp(phoneNumber: string, otp: string): void {
  otpStore.set(phoneNumber, { otp, timestamp: Date.now() });
}

export function verifyOtp(phoneNumber: string, otpToVerify: string): boolean {
  const stored = otpStore.get(phoneNumber);

  if (!stored) {
    return false; // No OTP found for this number
  }

  const isExpired = Date.now() - stored.timestamp > OTP_EXPIRY_MS;
  if (isExpired) {
    otpStore.delete(phoneNumber);
    return false; // OTP has expired
  }

  if (stored.otp === otpToVerify) {
    otpStore.delete(phoneNumber); // OTP is used, so remove it
    return true;
  }

  return false;
}

    