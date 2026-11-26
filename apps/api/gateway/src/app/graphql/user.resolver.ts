// gateway/src/users.resolver.ts
import { Inject } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { UserGraph } from './user.model';

@Resolver(() => UserGraph)
export class UsersResolver {
  constructor(@Inject('AUTH_SERVICE') private readonly auth: ClientProxy) {}

  @Query(() => UserGraph, { nullable: true })
  user() {
    const data = {
  id: "usr_001",
  email: "sujan@example.com",
  password: "hashed_password_here",
  name: "Sujan Bhandari",
  nested:{
    meo:"hello",
    how:"how",

  }
}
return data
}
}