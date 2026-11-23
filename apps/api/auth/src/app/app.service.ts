import { Injectable } from '@nestjs/common';
import { PrismaService } from './prisma/prisma.service';

@Injectable()
export class AppService {
  constructor(private readonly prisma:PrismaService){}

  async data(){
    await this.prisma.auth.create({
    data:{
      name:"Hero from Sujan"
    }
    })
  }


  


 
}
