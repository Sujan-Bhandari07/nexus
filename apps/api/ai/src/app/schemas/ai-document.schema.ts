import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type AiDocumentDocument = HydratedDocument<AiDocument>;

@Schema({ timestamps: true, collection: "ai_documents" })
export class AiDocument {
  @Prop({ required: true, index: true })
  ownerId!: string;

  @Prop({ required: true, index: true })
  organizationId!: string;

  @Prop({ type: String, default: null, index: true })
  projectId!: string | null;

  @Prop({ required: true })
  name!: string;

  @Prop({ required: true })
  documentType!: string;

  @Prop({ required: true })
  text!: string;

  @Prop({ default: "private" })
  visibility!: string;

  @Prop({ type: String, default: null })
  qdrantPointIds!: string[] | null;

  @Prop({ default: "PENDING", index: true })
  indexingStatus!: "PENDING" | "INDEXED" | "FAILED";

  @Prop({ type: String, default: null })
  indexingError!: string | null;
}

export const AiDocumentSchema = SchemaFactory.createForClass(AiDocument);
