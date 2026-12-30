import { Module } from '@nestjs/common';
import { join } from "path";
import { AppController } from './app.controller';
import { AppService } from './app.service';
import {ConfigModule} from "@nestjs/config"
import { PrismaModule } from './prisma/prisma.module';
import { ClientsModule, Transport } from "@nestjs/microservices";
import { ConfigService } from "@nestjs/config";

@Module({
  imports: [
     ConfigModule.forRoot({
       isGlobal: true,
       envFilePath: [
         join(process.cwd(), "apps/api/payment/.env"),
         join(process.cwd(), ".env"),
       ],
     }),
     PrismaModule,
     ClientsModule.registerAsync([{ name: "AUTH_SERVICE", imports: [ConfigModule], inject: [ConfigService], useFactory: (config: ConfigService) => ({ transport: Transport.RMQ, options: { urls: [config.getOrThrow<string>("RABBITMQ_URL")], queue: config.getOrThrow<string>("AUTH_QUEUE"), queueOptions: { durable: true } } }) }])
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
