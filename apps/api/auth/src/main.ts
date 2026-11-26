/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import {Transport,MicroserviceOptions} from "@nestjs/microservices"

async function bootstrap() {
  process.title="Auth service"
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBIYTMQ_URL],
        queue: process.env.AUTH_QUEUE ,
        queueOptions: {
          durable: true,
        },
      },
    },
  );

  await app.listen();
  Logger.log("auth service started");
}

bootstrap();
