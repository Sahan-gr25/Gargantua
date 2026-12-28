import fs from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectDB } from "../lib/mongodb";
import User from "../models/User";

function loadEnvFileIfExists(filename: string) {
  const fullPath = path.resolve(process.cwd(), filename);
  if (!fs.existsSync(fullPath)) return;

  const content = fs.readFileSync(fullPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (!(key in process.env)) {
      process.env[key] = value;
    }
  }
}

async function main() {
  loadEnvFileIfExists(".env.local");
  loadEnvFileIfExists(".env");

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "Gargantua Admin";

  if (!email || !password) {
    console.error(
      "Missing ADMIN_EMAIL or ADMIN_PASSWORD. Set them in .env.local before running `npm run seed:admin`."
    );
    process.exit(1);
  }

  if (password.length < 6) {
    console.error("ADMIN_PASSWORD must be at least 6 characters long.");
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email }).select("+password");
  if (existing) {
    existing.name = name;
    existing.password = password;
    existing.role = "admin";
    existing.isActive = true;
    await existing.save();
    console.log(`Updated admin user in MongoDB Atlas: ${existing.email}`);
  } else {
    const created = await User.create({
      name,
      email,
      password,
      role: "admin",
      isActive: true,
    });
    console.log(`Created admin user in MongoDB Atlas: ${created.email}`);
  }
}

main()
  .catch((error) => {
    console.error("Failed to seed admin user:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {});
  });
