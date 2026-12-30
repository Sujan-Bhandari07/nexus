import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type NotificationDocument = HydratedDocument<Notification>;

@Schema({ timestamps: true, collection: "notifications" })
export class Notification {
  @Prop({ required: true, index: true })
  userId!: string;

  @Prop({ type: String })
  eventId!: string | null;

  @Prop({ required: true, index: true })
  type!: string;

  @Prop({ required: true })
  title!: string;

  @Prop({ default: "" })
  message!: string;

  @Prop({ type: Object, default: {} })
  data!: Record<string, unknown>;

  @Prop({ type: Date, default: null, index: true })
  readAt!: Date | null;

  @Prop({ type: Date, default: null })
  expiresAt!: Date | null;
}

export const NotificationSchema = SchemaFactory.createForClass(Notification);
NotificationSchema.index({ userId: 1, readAt: 1, createdAt: -1 });
NotificationSchema.index({ eventId: 1 }, { unique: true, partialFilterExpression: { eventId: { $type: "string" } } });
