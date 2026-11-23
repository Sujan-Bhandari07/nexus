// gateway/src/users.resolver.ts
import { Inject } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { User } from './user.model';

@Resolver(() => User)
export class UsersResolver {
  constructor(@Inject('USERS_SERVICE') private readonly users: ClientProxy) {}

  @Query(() => User, { nullable: true })
  user(@Args('id', { type: () => ID }) id: string) {
    return firstValueFrom(this.users.send({ cmd: 'get_user' }, { id }));
  }
}