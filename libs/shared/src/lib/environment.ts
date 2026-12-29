export function requireEnvironmentVariable(name: string, application: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}" for ${application} microservice.`,
    );
  }
  return value;
}
