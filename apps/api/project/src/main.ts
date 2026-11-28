/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import 'dotenv/config';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { ServiceExceptionFilter } from '@nexus/filters';



async function bootstrap() {
  process.title = 'Project service';
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [process.env.RABBITMQ_URL],
        queue: process.env.PROJECT_QUEUE || 'project_queue',
        queueOptions: {
          durable: true,
        },
      },
    },
  );
  app.useGlobalFilters(new ServiceExceptionFilter());
  await app.listen();
  Logger.log('Project service started');
}

bootstrap();
