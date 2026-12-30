import { Module } from "@nestjs/common";
// import { AppController } from './app.controller';

import { GraphQLModule } from "@nestjs/graphql";
import { ApolloDriver, ApolloDriverConfig } from "@nestjs/apollo";
import { join } from "path";
import { WorkspaceResolver } from "./graphql/workspace.resolver";
import { JsonScalar } from "./graphql/json.scalar";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./controllers/auth.controller";
import { OrganizationController } from "./controllers/organization.controller";
import { ProjectController } from "./controllers/project.controller";
import { TaskController } from "./controllers/task.controller";
import { NotificationController } from "./controllers/notification.controller";
import { ChatController } from "./controllers/chat.controller";
import { AiController } from "./controllers/ai.controller";
import { ChatGateway } from "./gateways/chat.gateway";
import { PaymentController } from "./controllers/payment.controller";
import { SuperAdminGuard } from "./guards/super-admin.guard";
import { SuperAdminController } from "./controllers/super-admin.controller";
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: [
        join(process.cwd(), "apps/api/gateway/.env"),
        join(process.cwd(), ".env"),
      ],
    }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.getOrThrow<string>("JWT_SECRET"),
        signOptions: {
          expiresIn: "7d",
        },
      }),
    }),
    GraphQLModule.forRoot<ApolloDriverConfig>({
      driver: ApolloDriver,
      autoSchemaFile: join(
        process.cwd(),
        "apps/api/gateway/src/app/graphql/schema.gql",
      ), // code-first
      sortSchema: true,
      graphiql: true,
      context: ({ req }) => ({ req }),
    }),
    ClientsModule.registerAsync([
      {
        name: "AUTH_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("AUTH_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },

       {
        name: "ORGANIZATION_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("ORGANIZATION_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },

       {
        name: "PROJECT_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("PROJECT_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },
      {
        name: "TASK_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("TASK_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },
      {
        name: "NOTIFICATION_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("NOTIFICATION_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },
      {
        name: "CHAT_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("CHAT_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },
      {
        name: "AI_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("AI_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },
      {
        name: "PAYMENT_SERVICE",
        imports: [ConfigModule],
        inject: [ConfigService],
        useFactory: (config: ConfigService) => ({
          transport: Transport.RMQ,
          options: {
            urls: [config.getOrThrow<string>("RABBITMQ_URL")],
            queue: config.getOrThrow<string>("PAYMENT_QUEUE"),
            queueOptions: { durable: true },
          },
        }),
      },
    ]),
  ],
  controllers: [AuthController,OrganizationController,ProjectController,TaskController,NotificationController,ChatController,AiController,PaymentController,SuperAdminController],
  providers: [WorkspaceResolver, JsonScalar, ChatGateway, SuperAdminGuard],
})
export class AppModule {}
