/**
 * This is not a production server yet!
 * This is only a minimal backend to get started.
 */
import helmet from "helmet";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { Logger } from "@nestjs/common";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app/app.module";
import { writeFileSync } from "fs";
import cookieParser from "cookie-parser"
import { join } from "path";
import { GatewayExceptionFilter } from "@nexus/filters";
import dotenv from "dotenv";
import { requireEnvironmentVariable } from "@nexus/shared";

dotenv.config({ path: join(process.cwd(), "apps/api/gateway/.env") });
dotenv.config({ path: join(process.cwd(), ".env") });

async function bootstrap() {
  process.title = "gateway";
  const app = await NestFactory.create(AppModule);

  const config = new DocumentBuilder()
    .setTitle("Nexus API")
    .setDescription("Nexus API Documentation")
    .setVersion("1.0")
    .addServer("http://localhost:8000/api", "Development url")
    .addBearerAuth()
    .addCookieAuth("token", {
      type: "apiKey",
      in: "cookie",
    })
    .build();

  // 1. Generate OpenAPI document
  const document = SwaggerModule.createDocument(app, config);

  // 2. Save JSON in Nx workspace root
  writeFileSync(
    join(process.cwd(), "openapi.json"),
    JSON.stringify(document, null, 2),
  );

  // 3. Configure Swagger UI
  SwaggerModule.setup("api/docs", app, document);
  app.use(
    helmet({
      contentSecurityPolicy: {
        directives: {
          scriptSrc: ["'self'", "'unsafe-inline'", "https://unpkg.com"],
        },
      },
    }),
  );
  const globalPrefix = "api";
  app.setGlobalPrefix(globalPrefix);
  app.use(cookieParser())
  const allowedOrigins = requireEnvironmentVariable("FRONTEND_URL", "Gateway")
    .split(",")
    .map((origin) => new URL(origin.trim()).origin);
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ["GET", "HEAD", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  });
  const port = requireEnvironmentVariable("GATEWAY_PORT", "Gateway");
  app.useGlobalFilters(new GatewayExceptionFilter());
  await app.listen(port);
  Logger.log(
    `🚀 gateway is running on: http://localhost:${port}/${globalPrefix}`,
  );
}

bootstrap();
