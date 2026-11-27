import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import{RedisModule} from "@nexus/redis"

import{ConfigModule} from "@nestjs/config"
import {MediaClientModule} from "@nexus/medias"


@Module({
  imports: [
     ConfigModule.forRoot({isGlobal:true}),
    PrismaModule,
    RedisModule.forRoot({keyPrefix:"auth"}), 
    MediaClientModule


  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
