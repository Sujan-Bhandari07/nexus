import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AiConversationDocument = HydratedDocument<AiConversation>;

@Schema({ timestamps: true, collection: "ai_conversations" })
export class AiConversation {
  @Prop({ required: true, index: true })
  ownerId!: string;

  @Prop({ type: String, default: null, index: true })
  organizationId!: string | null;

  @Prop({ type: String, default: null, index: true })
  projectId!: string | null;

  @Prop({ default: "Nexus AI conversation" })
  title!: string;
}

export const AiConversationSchema = SchemaFactory.createForClass(AiConversation);
AiConversationSchema.index({ ownerId: 1, updatedAt: -1 });
