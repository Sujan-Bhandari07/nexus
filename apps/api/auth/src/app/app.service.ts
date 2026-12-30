import {
  ConflictException,
  ForbiddenException,
  OnModuleInit,
  Inject,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { MediaClient } from "@nexus/medias";
import { REDIS_CLIENT } from "@nexus/redis";
import {
  IGetMembers,
  IGetProfile,
  IGoogleLogin,
  IManualLogin,
  IManualSignUp,
  IUpdateProfile,
  EmailNotificationEvent,
  publishEmailNotification,
  success,
} from "@nexus/shared";
import { getAuth } from "firebase-admin/auth";
import Redis from "ioredis";
import { getFirebaseApp } from "./config/firebase";
import { PrismaService } from "./prisma/prisma.service";
import bcrypt from "bcrypt";
import { defaultProfilePic } from "../static/default.profilepic";
import { ClientProxy } from "@nestjs/microservices";
import { ConfigService } from "@nestjs/config";
import { Prisma } from "./generated/prisma/client";

@Injectable()
export class AppService implements OnModuleInit {
  private readonly logger = new Logger(AppService.name);

  constructor(
    @Inject(REDIS_CLIENT) private readonly redis: Redis,
    private readonly media: MediaClient,
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
    @Inject("NOTIFICATION_SERVICE")
    private readonly notificationClient: ClientProxy,
  ) {}

  async onModuleInit() {
    const configuredEmail = this.config.get<string>("SUPERADMIN_EMAIL")?.trim().toLowerCase();
    const configuredPassword = this.config.get<string>("SUPERADMIN_PASSWORD");
    if (!configuredEmail || !configuredPassword?.trim()) {
      throw new Error("Super Admin bootstrap requires both SUPERADMIN_EMAIL and SUPERADMIN_PASSWORD in apps/api/auth/.env or the workspace .env.");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(configuredEmail) || configuredPassword.length < 12) {
      throw new Error("Super Admin bootstrap credentials are invalid; use a valid email and a password of at least 12 characters.");
    }
    const existingAdmin = await this.prisma.auth.findFirst({ where: { platformRole: "SUPER_ADMIN" } });
    if (existingAdmin) return;
    const existingAccount = await this.prisma.auth.findUnique({ where: { email: configuredEmail } });
    if (existingAccount) throw new ConflictException("Configured Super Admin email belongs to an existing regular account; refusing to promote or overwrite it.");
    const password = await bcrypt.hash(configuredPassword, 12);
    await this.prisma.auth.create({ data: { fullName: "Super Admin", email: configuredEmail, password, profilePic: defaultProfilePic, platformRole: "SUPER_ADMIN" } });
    this.logger.log("Initial Super Admin account created from environment configuration.");
  }

  async superAdminLogin(data: IManualLogin) {
    const email = data.email.trim().toLowerCase();
    const user = await this.prisma.auth.findUnique({ where: { email } });
    if (!user || user.platformRole !== "SUPER_ADMIN" || !user.password || !(await bcrypt.compare(data.password, user.password))) {
      throw new ForbiddenException("Invalid Super Admin credentials.");
    }
    const token = await this.jwtService.signAsync({ id: user.id });
    return { token, payload: { id: user.id, fullName: user.fullName, email: user.email, profilePic: user.profilePic, platformRole: user.platformRole } };
  }

  async loginWithGoogle(data: IGoogleLogin) {
    const app = getFirebaseApp();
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
      this.publishWelcomeEmail(user.id, user.fullName);
    }
    if (!user) {
      throw new InternalServerErrorException(
        "Something went wrong . Pls try again.",
      );
    }
    const token = await this.jwtService.signAsync({ id: user.id });

    return {
      token,
      payload: user,
    };
  }

  async manualLogin(data: IManualLogin) {
    const { email, password } = data;
    const existingUser = await this.prisma.auth.findUnique({
      where: {
        email,
      },
    });

    if (!existingUser) {
      throw new NotFoundException("User not found.");
    }

    const decrptedPassword = await bcrypt.compare(
      password,
      existingUser.password,
    );

    if (!decrptedPassword) {
      throw new ConflictException("Pls provide the correct credentials.");
    }

    const token = await this.jwtService.signAsync({ id: existingUser.id });
    return {
      token,
      payload: {
        fullName: existingUser.fullName,
        email: existingUser.email,
        profilePic: existingUser.profilePic,
        id: existingUser.id,
      },
    };
  }

  async manualSignUp(data: IManualSignUp) {
    const { email, password, fullName } = data;
    const existingUser = await this.prisma.auth.findUnique({
      where: {
        email,
      },
    });
    if (existingUser) {
      throw new ConflictException("User already exist.");
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const buffer = Buffer.from(defaultProfilePic.split(",")[1], "base64");
    const base64String = `data:image/jpeg;base64,${buffer.toString("base64")}`;

    const profilePic = await this.media.upload(base64String, "proflie");
    if (!profilePic) {
      throw new InternalServerErrorException(
        "Something went wrong with Media Service.",
      );
    }

    const newUser = await this.prisma.auth.create({
      data: {
        fullName,
        email,
        password: hashedPassword,
        profilePic: profilePic.url,
      },
    });
    if (!newUser) {
      throw new InternalServerErrorException(
        "Couldnot creatre user.Pls try again",
      );
    }
    this.publishWelcomeEmail(newUser.id, newUser.fullName);

    const token = await this.jwtService.signAsync({ id: newUser.id });
    return {
      token,
      payload: {
        fullName: newUser.fullName,
        email: newUser.email,
        profilePic: newUser.profilePic,
        id: newUser.id,
      },
    };
  }

  async getProfile(data: IGetProfile) {
    const profile = await this.prisma.auth.findUnique({
      where: {
        id: data.id,
      },
      omit: {
        password: true,
        firebaseId:true
      },
    });

    if (!profile) {
      throw new NotFoundException("User not found");
    }

    return success("User found", profile);
  }

  async updateProfile(data: IUpdateProfile) {
    const { fullName, password, profilePic, id } = data;
    const user = await this.prisma.auth.findUnique({
      where: {
        id,
      },
    });
    const updatedData:Record<string,string> = {};

    if (!user) {
      throw new NotFoundException("User not found .");
    }

    if (fullName) {
      updatedData.fullName = fullName;
    }
    if (password) {
      const hashedPassword = await bcrypt.hash(password, 10);
      updatedData.password = hashedPassword;
    }

    if (profilePic) {
      const profile = await this.media.upload(profilePic, "profile");
      if (!profile) {
        throw new InternalServerErrorException(
          "Something went wrong with media services.",
        );
      }
      updatedData.profilePic = profile.url;
    }

    const updatedUser = await this.prisma.auth.update({
      where: {
        id,
      },
      data: updatedData,
      omit: {
        password: true,
      },
    });

    if (password) {
      const event: EmailNotificationEvent = {
        eventId: `password-changed:${updatedUser.id}:${updatedUser.updatedAt.toISOString()}`,
        type: "PASSWORD_CHANGED",
        recipientUserId: updatedUser.id,
        data: {},
      };
      publishEmailNotification(this.notificationClient, this.logger, event);
    }

    return success("User updated successfully.", updatedUser);
  }

  async getMembers(data:IGetMembers){
    const members = await this.prisma.auth.findMany({
      where:{
        id:{
          in:data.membersIds
        }
      },
      select:{
        id:true,
        fullName:true,email:true,profilePic:true
      }
    })

    return members

  }

  private async requireSuperAdmin(actorId: string) {
    const actor = await this.prisma.auth.findUnique({ where: { id: actorId }, select: { platformRole: true } });
    if (actor?.platformRole !== "SUPER_ADMIN") throw new ForbiddenException("Super Admin access is required.");
  }

  async adminUsers(data: { actorId: string; query?: string; role?: string; page?: number; limit?: number }) {
    await this.requireSuperAdmin(data.actorId);
    const page = Math.max(1, data.page ?? 1);
    const take = Math.min(100, Math.max(1, data.limit ?? 25));
    const where: Prisma.AuthWhereInput = {
      ...(data.role === "SUPER_ADMIN" || data.role === "USER" ? { platformRole: data.role } : {}),
      ...(data.query?.trim() ? { OR: [{ fullName: { contains: data.query.trim(), mode: "insensitive" as const } }, { email: { contains: data.query.trim(), mode: "insensitive" as const } }] } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.auth.findMany({ where, select: { id: true, fullName: true, email: true, profilePic: true, platformRole: true, createdAt: true }, orderBy: { createdAt: "desc" }, skip: (page - 1) * take, take }),
      this.prisma.auth.count({ where }),
    ]);
    return { items, total, page, limit: take };
  }

  async adminStats(actorId: string) {
    await this.requireSuperAdmin(actorId);
    const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
    const [totalUsers, usersThisMonth, recentUsers, registrations] = await Promise.all([
      this.prisma.auth.count(),
      this.prisma.auth.count({ where: { createdAt: { gte: monthStart } } }),
      this.prisma.auth.findMany({ select: { id: true, fullName: true, email: true, platformRole: true, createdAt: true }, orderBy: { createdAt: "desc" }, take: 8 }),
      this.prisma.auth.findMany({ where: { createdAt: { gte: new Date(new Date().getFullYear(), new Date().getMonth() - 11, 1) } }, select: { createdAt: true } }),
    ]);
    const userRegistrationTrend = Array.from({ length: 12 }, (_, index) => {
      const date = new Date(new Date().getFullYear(), new Date().getMonth() - 11 + index, 1);
      return { month: date.toISOString().slice(0, 7), count: registrations.filter((item) => item.createdAt.getFullYear() === date.getFullYear() && item.createdAt.getMonth() === date.getMonth()).length };
    });
    return { totalUsers, usersThisMonth, recentUsers, userRegistrationTrend };
  }

  async searchUsers(data: { query: string; limit?: number }) {
    const query = data.query.trim();
    if (query.length < 2) return success("Enter at least two characters to search.", []);
    const limit = Math.min(Math.max(data.limit ?? 20, 1), 50);
    const users = await this.prisma.auth.findMany({
      where: {
        OR: [
          { fullName: { contains: query, mode: "insensitive" } },
          { email: { contains: query, mode: "insensitive" } },
        ],
      },
      select: { id: true, fullName: true, email: true, profilePic: true },
      orderBy: { fullName: "asc" },
      take: limit,
    });
    return success("Users found.", users);
  }

  private publishWelcomeEmail(userId: string, fullName: string): void {
    const event: EmailNotificationEvent = {
      eventId: `welcome:${userId}`,
      type: "WELCOME",
      recipientUserId: userId,
      data: { fullName },
    };
    publishEmailNotification(this.notificationClient, this.logger, event);
  }
}
