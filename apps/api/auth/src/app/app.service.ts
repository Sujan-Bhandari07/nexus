import { Inject, Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';
import { REDIS_CLIENT } from '@nexus/redis';
import Redis from 'ioredis';
import { MediaClient} from "@nexus/medias"

@Injectable()
export class AppService {
 constructor( @Inject(REDIS_CLIENT) private readonly redis: Redis,
 private readonly media:MediaClient,
private readonly prisma:PrismaService
){}

  async data(){
    await this.prisma.auth.create({
    data:{
      name:"Hero from Sujan",
      email:"sujanbhandari474@gmail.com",
      password:"Sujan"
      
      
    }
    })
  }


  


 
}
