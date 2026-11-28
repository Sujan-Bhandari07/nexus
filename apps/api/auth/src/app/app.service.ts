import { Inject, Injectable, InternalServerErrorException } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";
import { REDIS_CLIENT } from "@nexus/redis";
import Redis from "ioredis";
import { MediaClient } from "@nexus/medias";
import { getAuth } from "firebase-admin/auth";
import { app } from "./config/firebase";
import {IGoogleLogin, success} from "@nexus/shared"
import { JwtService } from "@nestjs/jwt";

@Injectable()
export class AppService {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly media: MediaClient,
    private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
  ) {}

  async loginWithGoogle(data: IGoogleLogin) {
    const decoded = await getAuth(app).verifyIdToken(data.firebaseToken);
    let user = await this.prisma.auth.findUnique({
      where: {
        email: decoded.email,
      },
    });
    if (!user) {
      user = await this.prisma.auth.create({
        data: {
          fullName: decoded.name,
          email: decoded.email,
          firebaseId: decoded.uid,
          profilePic: decoded.picture,
        },
      });
    }
    if(!user){
      throw new InternalServerErrorException("Something went wrong . Pls try again.")
    }
    const token = await this.jwtService.signAsync({id:user.id})

    return{
      token,
      payload:user

    }


  }
}
