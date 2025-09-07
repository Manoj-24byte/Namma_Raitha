
import type { NextApiRequest, NextApiResponse } from 'next';
import { Twilio } from 'twilio';
import { setOtp } from '@/lib/otp-store';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

const client = new Twilio(accountSid, authToken);

// A simple random 6-digit OTP generator
const generateOtp = () => Math.floor(100000 + Math.random() * 900000).toString();

export default async function handler(req: NextApiRequest, res: NextApiResponse) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const { phoneNumber } = req.body;

  if (!phoneNumber) {
    return res.status(400).json({ error: 'Phone number is required' });
  }

  if (!accountSid || !authToken || !twilioPhoneNumber) {
     return res.status(500).json({ error: 'Twilio credentials are not configured on the server.' });
  }

  const otp = generateOtp();

  try {
    // Store the OTP before sending
    setOtp(phoneNumber, otp);
    
    // Send the OTP via WhatsApp
    await client.messages.create({
      body: `Your Namma Raitha verification code is: ${otp}`,
      from: `whatsapp:${twilioPhoneNumber}`,
      to: `whatsapp:+91${phoneNumber}`, // Assuming Indian phone numbers
    });

    res.status(200).json({ success: true, message: 'OTP sent successfully via WhatsApp.' });
  } catch (error) {
    console.error('Twilio Error:', error);
    // It's good practice to not expose detailed internal errors to the client
    res.status(500).json({ error: 'Failed to send OTP.' });
  }
}

    