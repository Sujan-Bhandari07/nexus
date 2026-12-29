import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import{ConfigModule} from"@nestjs/config"
import {DbModule} from "@nexus/db"
import { PrismaModule } from './prisma/prisma.module';
import { AiConversation, AiConversationSchema } from './schemas/ai-conversation.schema';
import { AiMessage, AiMessageSchema } from './schemas/ai-message.schema';
import { AiDocument, AiDocumentSchema } from './schemas/ai-document.schema';
import { RedisModule } from '@nexus/redis';

@Module({
  imports: [
    ConfigModule.forRoot({isGlobal:true}),
    DbModule.forRoot(process.env.MONGO_URI),
    DbModule.forFeature([
      { name: AiConversation.name, schema: AiConversationSchema },
      { name: AiMessage.name, schema: AiMessageSchema },
      { name: AiDocument.name, schema: AiDocumentSchema },
    ]),
    RedisModule.forRoot(),
    PrismaModule
    
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
