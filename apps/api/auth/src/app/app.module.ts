import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import{RedisModule} from "@nexus/redis"
import { JwtModule } from '@nestjs/jwt';
import{ConfigModule, ConfigService} from "@nestjs/config"
import {MediaClientModule} from "@nexus/medias"
import { ClientsModule, Transport } from "@nestjs/microservices";
import { join } from "path";


@Module({
  imports: [
     ConfigModule.forRoot({
       isGlobal: true,
       envFilePath: [
         join(process.cwd(), "apps/api/auth/.env"),
         join(process.cwd(), ".env"),
       ],
     }),
    PrismaModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>('JWT_SECRET'),
        signOptions: {
          expiresIn: '7d',
        },
      }),
    }),
    RedisModule.forRoot({keyPrefix:"auth"}), 
    MediaClientModule,
    ClientsModule.registerAsync([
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
