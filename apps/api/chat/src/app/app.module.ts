import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import{ConfigModule} from "@nestjs/config"
import {DbModule} from "@nexus/db"
import { Conversation, ConversationSchema } from "./schemas/conversation.schema";
import { Message, MessageSchema } from "./schemas/message.schema";
import { join } from "path";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: [join(process.cwd(), "apps/api/chat/.env"), join(process.cwd(), ".env")] })
    ,DbModule.forRoot(process.env.MONGO_URI),
    DbModule.forFeature([
      { name: Conversation.name, schema: ConversationSchema },
      { name: Message.name, schema: MessageSchema },
    ])

  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
