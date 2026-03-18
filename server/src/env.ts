import dotenv from "dotenv";

dotenv.config();

export const env = {
  deepseekApiKey: process.env.DEEPSEEK_API_KEY,
  accessToken: process.env.ACCESS_TOKEN,
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret-change-in-production",
  port: Number(process.env.PORT || 8787),
};
