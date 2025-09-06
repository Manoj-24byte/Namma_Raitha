
import { NextResponse } from 'next/server';

// This should be the same in-memory store from send-otp route.
// In a real app, this would be a shared cache/DB like Redis.
const otpStore: { [key: string]: { otp: string, expires: number } } = {};


export async function POST(request: Request) {
  try {
    const { phoneNumber, otp } = await request.json();

    if (!phoneNumber || !otp) {
        return NextResponse.json({ error: 'Phone number and OTP are required' }, { status: 400 });
    }

    const storedOtpData = otpStore[phoneNumber];

    if (!storedOtpData) {
        return NextResponse.json({ error: 'Invalid or expired OTP.' }, { status: 400 });
    }

    if (Date.now() > storedOtpData.expires) {
        delete otpStore[phoneNumber]; // Clean up expired OTP
        return NextResponse.json({ error: 'OTP has expired.' }, { status: 400 });
    }

    if (storedOtpData.otp !== otp) {
        return NextResponse.json({ error: 'Invalid OTP.' }, { status: 400 });
    }
    
    // OTP is correct, clean it up so it can't be reused
    delete otpStore[phoneNumber];

    return NextResponse.json({ success: true, message: 'OTP verified successfully' });

  } catch (error) {
    console.error('Error verifying OTP:', error);
    return NextResponse.json({ error: 'An internal server error occurred.' }, { status: 500 });
  }
}
