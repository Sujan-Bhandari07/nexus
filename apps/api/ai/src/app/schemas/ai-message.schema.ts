import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AiMessageDocument = HydratedDocument<AiMessage>;

@Schema({ timestamps: true, collection: "ai_messages" })
export class AiMessage {
  @Prop({ required: true, index: true })
  conversationId!: string;

  @Prop({ required: true, enum: ["system", "user", "assistant"] })
  role!: "system" | "user" | "assistant";

  @Prop({ required: true })
  content!: string;
}

export const AiMessageSchema = SchemaFactory.createForClass(AiMessage);
AiMessageSchema.index({ conversationId: 1, createdAt: 1 });
