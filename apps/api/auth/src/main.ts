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
        urls: ['amqp://admin:admin123@localhost:5672'],
        queue: process.env.USER_QUEUE as string ?? "user_queue",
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
