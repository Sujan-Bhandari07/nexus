import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { CloudinaryProvider } from './cloudinary.provider';
import { join } from "path";

@Module({
  imports: [ConfigModule.forRoot({ isGlobal: true, envFilePath: [join(process.cwd(), "apps/api/media/.env"), join(process.cwd(), ".env")] })],
  controllers: [AppController],
  providers: [AppService, CloudinaryProvider],
})
export class AppModule {}
