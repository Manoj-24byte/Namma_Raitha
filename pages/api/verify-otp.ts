
import type { NextApiRequest, NextApiResponse } from 'next';
import { verifyOtp } from '@/lib/otp-store';

export default function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { phoneNumber, otp } = req.body;

  if (!phoneNumber || !otp) {
    return res.status(400).json({ error: 'Phone number and OTP are required' });
  }

  const isValid = verifyOtp(phoneNumber, otp);

  if (isValid) {
    res.status(200).json({ success: true, message: 'OTP verified successfully.' });
  } else {
    res.status(400).json({ error: 'Invalid or expired OTP.' });
  }
}

    