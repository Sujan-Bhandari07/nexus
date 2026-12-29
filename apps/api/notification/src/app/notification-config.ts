export function validateNotificationConfig(
  config: Record<string, unknown>,
): Record<string, unknown> {
  const requiredKeys = [
    "SMTP_KEY",
    "SMTP_PORT",
    "SMTP_SERVER",
    "SMTP_USER",
    "SENDER_EMAIL",
    "FRONTEND_URL",
    "RABBITMQ_URL",
    "NOTIFICATION_QUEUE",
    "AUTH_QUEUE",
    "MONGO_URI",
  ];
  const missingKeys = requiredKeys.filter((key) => {
    const value = config[key];
    return typeof value !== "string" || !value.trim();
  });
  if (missingKeys.length > 0) {
    throw new Error(
      `[Notification] Missing required environment variable(s): ${missingKeys.join(", ")}`,
    );
  }

  const port = Number(config.SMTP_PORT);
  if (port !== 465 && port !== 587) {
    throw new Error(
      "[Notification] SMTP_PORT must be 465 (TLS) or 587 (STARTTLS).",
    );
  }
  if (
    typeof config.SENDER_EMAIL !== "string" ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(config.SENDER_EMAIL)
  ) {
    throw new Error("[Notification] SENDER_EMAIL must be a valid email address.");
  }
  try {
    const frontendUrl = new URL(config.FRONTEND_URL as string);
    if (frontendUrl.protocol !== "http:" && frontendUrl.protocol !== "https:") {
      throw new Error();
    }
  } catch {
    throw new Error("[Notification] FRONTEND_URL must be a valid absolute URL.");
  }
  return config;
}
