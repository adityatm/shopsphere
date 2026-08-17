import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { MailerModule } from '@nestjs-modules/mailer';

import { MailService } from './mail.service';

@Module({
  imports: [
    ConfigModule,

    MailerModule.forRootAsync({
      imports: [ConfigModule],

      inject: [ConfigService],

      useFactory: (configService: ConfigService) => {
        const host = configService.get<string>('MAIL_HOST');
        const port = Number(configService.get<string>('MAIL_PORT'));
        const user = configService.get<string>('MAIL_USER');
        const password = configService.get<string>('MAIL_PASSWORD');
        const from = configService.get<string>('MAIL_FROM');

        console.log('========== MAIL CONFIG ==========');
        console.log({
          host,
          port,
          user,
          hasPassword: !!password,
          from,
        });

        return {
          transport: {
            host,
            port,
            secure: port === 465,

            auth: {
              user,
              pass: password,
            },
          },

          defaults: {
            from: `"ShopSphere" <${from}>`,
          },
        };
      },
    }),
  ],

  providers: [MailService],

  exports: [MailService],
})
export class MailModule {}
