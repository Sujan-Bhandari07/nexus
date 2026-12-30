/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import{Transport,MicroserviceOptions} from "@nestjs/microservices"
import {ServiceExceptionFilter} from "@nexus/filters"
import dotenv from "dotenv";
import { join } from "path";
import { requireEnvironmentVariable } from "@nexus/shared";

dotenv.config({ path: join(process.cwd(), "apps/api/notification/.env") });
dotenv.config({ path: join(process.cwd(), ".env") });

async function bootstrap() {
  process.title="Notification service"
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [requireEnvironmentVariable("RABBITMQ_URL", "Notification")],
        queue: requireEnvironmentVariable("NOTIFICATION_QUEUE", "Notification"),
        queueOptions: {
          durable: true,
        },
      },
    },
  );
app.useGlobalFilters(new ServiceExceptionFilter())
  await app.listen();
  Logger.log("Notification service started");
}

bootstrap();
