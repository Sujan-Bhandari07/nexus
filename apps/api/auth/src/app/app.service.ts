import { Inject, Injectable, InternalServerErrorException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { MediaClient } from "@nexus/medias";
import { REDIS_CLIENT } from "@nexus/redis";
import { IGoogleLogin } from "@nexus/shared";
import { getAuth } from "firebase-admin/auth";
import Redis from "ioredis";
import { getFirebaseApp } from "./config/firebase";
import { PrismaService } from "./prisma/prisma.service";

@Injectable()
export class AppService {
  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly media: MediaClient,
    private readonly prisma: PrismaService,
        private readonly jwtService: JwtService,
  ) {}

  async loginWithGoogle(data: IGoogleLogin) {
    const app =getFirebaseApp()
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
