import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule, ConfigService } from "@nestjs/config";
import { DbModule } from "@nexus/db";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { join } from "path";
import { Notification, NotificationSchema } from "./schemas/notification.schema";
import { EmailDelivery, EmailDeliverySchema } from "./schemas/email-delivery.schema";
import { EmailService } from "./email.service";
import { validateNotificationConfig } from "./notification-config";

@Module({
  imports: [
     ConfigModule.forRoot({
       isGlobal: true,
       envFilePath: [
         join(process.cwd(), "apps/api/notification/.env"),
         join(process.cwd(), ".env"),
       ],
       validate: validateNotificationConfig,
     }),
     DbModule.forRoot(process.env.MONGO_URI),
     DbModule.forFeature([
       { name: Notification.name, schema: NotificationSchema },
       { name: EmailDelivery.name, schema: EmailDeliverySchema },
     ]),
     ClientsModule.registerAsync([
       {
         name: "AUTH_SERVICE",
         imports: [ConfigModule],
         inject: [ConfigService],
         useFactory: (config: ConfigService) => ({
           transport: Transport.RMQ,
           options: {
             urls: [config.getOrThrow<string>("RABBITMQ_URL")],
             queue: config.getOrThrow<string>("AUTH_QUEUE"),
             queueOptions: { durable: true },
           },
         }),
       },
     ]),
  ],
  controllers: [AppController],
  providers: [AppService, EmailService],
})
export class AppModule {}
