
import { NextResponse } from 'next/server';
import { otpStore } from '@/lib/otp-store';


export async function POST(request: Request) {
  try {
    const { phoneNumber, otp } = await request.json();

    if (!phoneNumber || !otp) {
        return NextResponse.json({ error: 'Phone number and OTP are required' }, { status: 400 });
    }

    const fullPhoneNumber = `whatsapp:${phoneNumber}`;
    const storedOtpData = otpStore[fullPhoneNumber];

    if (!storedOtpData) {
        return NextResponse.json({ error: 'Invalid or expired OTP. Please try again.' }, { status: 400 });
    }

    if (Date.now() > storedOtpData.expires) {
        delete otpStore[fullPhoneNumber]; // Clean up expired OTP
        return NextResponse.json({ error: 'OTP has expired.' }, { status: 400 });
    }

    if (storedOtpData.otp !== otp) {
        return NextResponse.json({ error: 'Invalid OTP.' }, { status: 400 });
    }
    
    // OTP is correct, clean it up so it can't be reused
    delete otpStore[fullPhoneNumber];

    return NextResponse.json({ success: true, message: 'OTP verified successfully' });

  } catch (error) {
    console.error('Error verifying OTP:', error);
    return NextResponse.json({ error: 'An internal server error occurred.' }, { status: 500 });
  }
}
