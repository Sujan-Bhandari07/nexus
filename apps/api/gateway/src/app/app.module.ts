import { Module } from "@nestjs/common";
// import { AppController } from './app.controller';

import { GraphQLModule } from "@nestjs/graphql";
import { ApolloDriver, ApolloDriverConfig } from "@nestjs/apollo";
import { join } from "path";
import { UsersResolver } from "./graphql/user.resolver";
import { ConfigModule, ConfigService } from "@nestjs/config";
import { ClientsModule, Transport } from "@nestjs/microservices";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./controllers/auth.controller";
import { OrganizationController } from "./controllers/organization.controller";
import { ProjectController } from "./controllers/project.controller";
@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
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


    ]),
  ],
  controllers: [AuthController,OrganizationController,ProjectController],
  providers: [UsersResolver],
})
export class AppModule {}
