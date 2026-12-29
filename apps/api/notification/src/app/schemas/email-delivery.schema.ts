import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { HydratedDocument } from "mongoose";

export type EmailDeliveryDocument = HydratedDocument<EmailDelivery>;

@Schema({ timestamps: true, collection: "email_deliveries" })
export class EmailDelivery {
  @Prop({ required: true, unique: true, index: true })
  eventId!: string;

  @Prop({ required: true })
  type!: string;

  @Prop({
    required: true,
    enum: ["PENDING", "SENDING", "SENT", "FAILED"],
    default: "PENDING",
    index: true,
  })
  status!: string;

  @Prop({ default: 0 })
  attempts!: number;

  @Prop({ default: null })
  lastErrorCode!: string | null;

  @Prop({ default: null })
  sentAt!: Date | null;
}

export const EmailDeliverySchema = SchemaFactory.createForClass(EmailDelivery);
