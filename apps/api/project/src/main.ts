/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */

import dotenv from 'dotenv';
import { join } from 'path';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app/app.module';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { ServiceExceptionFilter } from '@nexus/filters';
import { requireEnvironmentVariable } from '@nexus/shared';

dotenv.config({ path: join(process.cwd(), 'apps/api/project/.env') });
dotenv.config({ path: join(process.cwd(), '.env') });



async function bootstrap() {
  process.title = 'Project service';
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.RMQ,
      options: {
        urls: [requireEnvironmentVariable('RABBITMQ_URL', 'Project')],
        queue: requireEnvironmentVariable('PROJECT_QUEUE', 'Project'),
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
