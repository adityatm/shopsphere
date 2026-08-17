import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { MailerService } from '@nestjs-modules/mailer';

@Injectable()
export class MailService {
  constructor(private readonly mailerService: MailerService) {}

  async sendPasswordResetOtp(email: string, otp: string) {
    try {
      await this.mailerService.sendMail({
        to: email,
        subject: 'ShopSphere Password Reset OTP',

        html: `
          <!DOCTYPE html>
          <html>
          <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
          </head>

          <body style="
            margin: 0;
            padding: 0;
            background: #f5f5f5;
            font-family: Arial, Helvetica, sans-serif;
          ">

            <div style="
              max-width: 600px;
              margin: 40px auto;
              background: #ffffff;
              border-radius: 10px;
              padding: 35px;
            ">

              <h2 style="margin-top: 0;">
                ShopSphere
              </h2>

              <h3>
                Password Reset Request
              </h3>

              <p>
                We received a request to reset your ShopSphere account password.
              </p>

              <p>
                Your OTP is:
              </p>

              <div style="
                font-size: 32px;
                font-weight: bold;
                letter-spacing: 8px;
                padding: 20px;
                text-align: center;
                background: #f4f4f4;
                border-radius: 8px;
                margin: 20px 0;
              ">
                ${otp}
              </div>

              <p>
                This OTP will expire in <strong>10 minutes</strong>.
              </p>

              <p>
                If you did not request a password reset,
                you can safely ignore this email.
              </p>

              <hr style="
                border: none;
                border-top: 1px solid #eeeeee;
                margin: 30px 0;
              ">

              <p style="
                font-size: 13px;
                color: #777777;
              ">
                This is an automated email from ShopSphere.
                Please do not reply to this email.
              </p>

            </div>

          </body>
          </html>
        `,
      });

      return true;
    } catch (error) {
      console.error('Password reset email failed:', error);

      throw new InternalServerErrorException(
        'Unable to send password reset email',
      );
    }
  }
}
