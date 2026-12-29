import { Module } from '@nestjs/common';
import { join } from "path";
import { AppController } from './app.controller';
import { AppService } from './app.service';
import {ConfigModule} from "@nestjs/config"
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
     ConfigModule.forRoot({
       isGlobal: true,
       envFilePath: [
         join(process.cwd(), "apps/api/payment/.env"),
         join(process.cwd(), ".env"),
       ],
     }),
     PrismaModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
