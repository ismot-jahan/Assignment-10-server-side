import dotenv from "dotenv";

dotenv.config();

const toBool = (val, fallback = true) => {
  if (val === undefined || val === null || val === "") return fallback;
  return String(val).toLowerCase() === "true";
};

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || "development",
  isProd: process.env.NODE_ENV === "production",
  mongodbUri: process.env.MONGODB_URI || "",
  dbName: process.env.DB_NAME || "krishihaat",
  clientUrl: (process.env.CLIENT_URL || "http://localhost:3000").replace(/\/+$/, ""),
  serverUrl: (process.env.SERVER_URL || "https://server-side-drab-pi.vercel.app").replace(/\/+$/, ""),
  betterAuthUrl: (process.env.BETTER_AUTH_URL || "http://localhost:3000").replace(/\/+$/, ""),
  jwtJwksUrl: process.env.JWT_JWKS_URL || "",
  jwtIssuer: process.env.JWT_ISSUER || "",
  jwtAudience: process.env.JWT_AUDIENCE || "",
  sslStoreId: process.env.SSLCOMMERZ_STORE_ID || "",
  sslStorePassword: process.env.SSLCOMMERZ_STORE_PASSWORD || "",
  sslIsSandbox: toBool(process.env.SSLCOMMERZ_IS_SANDBOX, true),
  geminiApiKey: process.env.GEMINI_API_KEY || "",
  geminiModel: process.env.GEMINI_MODEL || "gemini-2.5-flash",
};
