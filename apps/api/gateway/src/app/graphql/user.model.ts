// gateway/src/user.model.ts
import { Field, ID, ObjectType } from '@nestjs/graphql';
@ObjectType()
class Nested{
  @Field() meo:string
  @Field() how:string
}

@ObjectType()
export class UserGraph {
  @Field(() => ID) id: string;
  @Field() email: string;
  @Field({nullable:false}) password:string
  @Field() name:string
  @Field(()=>Nested) nested:Nested
}

