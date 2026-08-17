import { Injectable } from '@nestjs/common';

@Injectable()
export class SmsService {
  sendPasswordResetOtp(phone: string, otp: string) {
    console.log('');
    console.log('========== MOCK SMS ==========');
    console.log(`To: ${phone}`);
    console.log(`ShopSphere OTP: ${otp}`);
    console.log('Expires: 10 minutes');
    console.log('==============================');
    console.log('');

    return {
      success: true,
      provider: 'MOCK',
      phone,
    };
  }
}
