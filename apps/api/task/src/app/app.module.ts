import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import {ConfigModule} from "@nestjs/config"
import { PrismaModule } from './prisma/prisma.module';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigService } from '@nestjs/config';
import { join } from 'path';

@Module({
  imports: [
     ConfigModule.forRoot({
       isGlobal:true,
       envFilePath: [
         join(process.cwd(), 'apps/api/task/.env'),
         join(process.cwd(), '.env'),
       ],
     }),
     PrismaModule,
     ClientsModule.registerAsync([
       {
         name: "AUTH_SERVICE",
         imports: [ConfigModule],
         inject: [ConfigService],
         useFactory: (config: ConfigService) => ({ transport: Transport.RMQ, options: { urls: [config.getOrThrow<string>("RABBITMQ_URL")], queue: config.getOrThrow<string>("AUTH_QUEUE"), queueOptions: { durable: true } } }),
       },
       {
         name: "PROJECT_SERVICE",
         imports: [ConfigModule],
         inject: [ConfigService],
         useFactory: (config: ConfigService) => ({
           transport: Transport.RMQ,
           options: {
             urls: [config.getOrThrow<string>("RABBITMQ_URL")],
             queue: config.getOrThrow<string>("PROJECT_QUEUE"),
             queueOptions: { durable: true },
           },
         }),
       },
        {
           name: "NOTIFICATION_SERVICE",
           imports: [ConfigModule],
           inject: [ConfigService],
           useFactory: (config: ConfigService) => ({
             transport: Transport.RMQ,
             options: {
              urls: [config.getOrThrow<string>("RABBITMQ_URL")],
              queue: config.getOrThrow<string>("NOTIFICATION_QUEUE"),
              queueOptions: { durable: true },
                 persistent: true,
             },
           }),
        },
     ]),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
