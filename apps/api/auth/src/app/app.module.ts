import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import{RedisModule} from "@nexus/redis"
import { JwtModule } from '@nestjs/jwt';
import{ConfigModule, ConfigService} from "@nestjs/config"
import {MediaClientModule} from "@nexus/medias"


@Module({
  imports: [
     ConfigModule.forRoot({isGlobal:true}),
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
    MediaClientModule


  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
