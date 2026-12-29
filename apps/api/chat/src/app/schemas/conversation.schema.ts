import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type ConversationDocument = HydratedDocument<Conversation>;

@Schema({ timestamps: true, collection: "chat_conversations" })
export class Conversation {
  @Prop({ required: true, enum: ["organization", "project", "direct"], index: true })
  type!: "organization" | "project" | "direct";

  @Prop({ default: "" })
  name!: string;

  @Prop({ required: true, index: true })
  ownerId!: string;

  @Prop({ type: [String], required: true, index: true })
  memberIds!: string[];

  @Prop({ type: String, default: null })
  organizationId!: string | null;

  @Prop({ type: String, default: null })
  projectId!: string | null;
}

export const ConversationSchema = SchemaFactory.createForClass(Conversation);
ConversationSchema.index({ memberIds: 1, updatedAt: -1 });
