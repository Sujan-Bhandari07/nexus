import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import{ConfigModule} from"@nestjs/config"
import {DbModule} from "@nexus/db"
import { PrismaModule } from './prisma/prisma.module';

@Module({
  imports: [
    ConfigModule.forRoot({isGlobal:true}),
    DbModule.forRoot(process.env.MONGO_URI),
    PrismaModule
    
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
