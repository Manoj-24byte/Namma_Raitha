// In a production environment, use a more robust solution like Redis or a database.
export const otpStore: { [key: string]: { otp: string, expires: number } } = {};
