import "dotenv/config";
import { defineConfig } from "prisma/config";

const url = new URL(process.env["DIRECT_URL"]);
url.searchParams.set("schema", "payment"); // use "orders" in orders-service

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  datasource: {
    url: url.toString(),
  },
});