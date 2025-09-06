
import { NextResponse } from 'next/server';
import twilio from 'twilio';
import { otpStore } from '@/lib/otp-store';

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const twilioPhoneNumber = process.env.TWILIO_PHONE_NUMBER;

const client = twilio(accountSid, authToken);

export async function POST(request: Request) {
  try {
    const { phoneNumber } = await request.json();
    if (!phoneNumber) {
        return NextResponse.json({ error: 'Phone number is required' }, { status: 400 });
    }

    if (!accountSid || !authToken || !twilioPhoneNumber) {
        console.error("Twilio environment variables are not set.");
        return NextResponse.json({ error: 'Server configuration error.' }, { status: 500 });
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expires = Date.now() + 5 * 60 * 1000; // 5 minutes expiration

    // Store the OTP against the full `whatsapp:<number>` key
    const fullPhoneNumber = `whatsapp:${phoneNumber}`;
    otpStore[fullPhoneNumber] = { otp, expires };


    const message = await client.messages.create({
      body: `Your Namma Raitha verification code is: ${otp}`,
      from: twilioPhoneNumber,
      to: fullPhoneNumber,
    });

    console.log('OTP message sent successfully, SID:', message.sid);
    
    return NextResponse.json({ success: true, message: 'OTP sent successfully' });

  } catch (error) {
    console.error('Failed to send OTP:', error);
    // Avoid leaking detailed error info to the client
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred.';
    return NextResponse.json({ error: `Failed to send OTP. Please check the server logs. Error: ${errorMessage}` }, { status: 500 });
  }
}

    