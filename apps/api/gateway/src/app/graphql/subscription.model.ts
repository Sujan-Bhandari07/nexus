import { Field, GraphQLISODateTime, ID, ObjectType } from "@nestjs/graphql";

@ObjectType()
export class SubscriptionPlanGraph {
  @Field(() => ID) id!: string;
  @Field() name!: string;
  @Field() seatLimit!: number;
  @Field() priceAmount!: string;
  @Field() intervalDays!: number;
  @Field() active!: boolean;
}

@ObjectType()
export class OrganizationSubscriptionGraph {
  @Field(() => ID) id!: string;
  @Field(() => ID) organizationId!: string;
  @Field(() => ID) planId!: string;
  @Field({ nullable: true }) status?: string | null;
  @Field(() => GraphQLISODateTime, { nullable: true }) currentPeriodEnd?: Date | string | null;
  @Field(() => SubscriptionPlanGraph, { nullable: true }) plan?: SubscriptionPlanGraph | null;
}
