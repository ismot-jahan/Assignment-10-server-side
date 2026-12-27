import mongoose from "mongoose";
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { env } from "./env.js";

let cached = global.__krishihaatMongoose;
if (!cached) {
  cached = global.__krishihaatMongoose = { conn: null, promise: null, embeddedMongo: null };
}

function parseMongoTarget(uri) {
  try {
    const url = new URL(uri);
    return {
      hostname: url.hostname.toLowerCase(),
      port: Number(url.port) || 27017,
    };
  } catch {
    return { hostname: "", port: 27017 };
  }
}

function canConnect(hostname, port, timeoutMS = 800) {
  const host = hostname === "::1" ? "127.0.0.1" : hostname;
  return new Promise((resolve) => {
    const socket = net.connect({ host, port });
    const finish = (ok) => {
      socket.destroy();
      resolve(ok);
    };
    socket.setTimeout(timeoutMS, () => finish(false));
    socket.once("connect", () => finish(true));
    socket.once("error", () => finish(false));
  });
}

/**
 * Dev-only fallback: this project's .env points at a local MongoDB
 * (mongodb://127.0.0.1:27017), but a machine without MongoDB installed
 * crashed the server with ECONNREFUSED before it could even listen.
 * When the local MongoDB is unreachable (and we are not in production /
 * on Vercel), start an embedded mongod on the same port instead.
 * Data persists on disk under ~/.krishihaat-mongo-db (override with
 * LOCAL_MONGO_DB_PATH), outside the project so `node --watch` does not
 * restart-loop on database file writes. Set
 * KRISHIHAAT_DISABLE_EMBEDDED_MONGO=true to opt out.
 */
async function ensureLocalMongo() {
  const { hostname, port } = parseMongoTarget(env.mongodbUri);
  const isLocal = ["127.0.0.1", "localhost", "::1"].includes(hostname);
  const enabled =
    isLocal &&
    !env.isProd &&
    !process.env.VERCEL &&
    process.env.KRISHIHAAT_DISABLE_EMBEDDED_MONGO !== "true";
  if (!enabled || (await canConnect(hostname, port))) return;

  cached.embeddedMongo ??= await (async () => {
    let MongoMemoryServer;
    try {
      ({ MongoMemoryServer } = await import("mongodb-memory-server"));
    } catch {
      throw new Error(
        `No MongoDB reachable at ${hostname}:${port} and mongodb-memory-server is not installed. ` +
          `Install MongoDB locally, run "npm install", or point MONGODB_URI at a reachable database.`
      );
    }

    const dbPath =
      process.env.LOCAL_MONGO_DB_PATH || path.join(os.homedir(), ".krishihaat-mongo-db");
    fs.mkdirSync(dbPath, { recursive: true });
    console.log(
      `No MongoDB found at ${hostname}:${port} — starting embedded MongoDB on port ${port} ` +
        `(data: ${dbPath}; first run downloads the mongod binary).`
    );
    const server = await MongoMemoryServer.create({
      // Pinned: the default (8.3.x) Windows mongod binary needs newer
      // Windows API-set DLLs (api-ms-win-core-synch-l1-2-1) that are
      // absent on Windows 10 22H2, and exits with STATUS_DLL_NOT_FOUND.
      // 7.0.x runs on Win10 and is fully supported by Mongoose 8.x.
      binary: { version: process.env.LOCAL_MONGODB_VERSION || "7.0.14" },
      instance: { ip: "127.0.0.1", port, dbPath },
    });
    // Best-effort: don't leave an orphan mongod holding the port/dbPath lock.
    process.on("exit", () => {
      try {
        server.stop().catch(() => {});
      } catch {
        /* already gone */
      }
    });
    return server;
  })();
}

export async function connectDB() {
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!env.mongodbUri) {
    throw new Error("MONGODB_URI is not configured in environment variables.");
  }

  if (!cached.promise) {
    cached.promise = (async () => {
      await ensureLocalMongo();
      return mongoose.connect(env.mongodbUri, {
        dbName: env.dbName,
        maxPoolSize: 10,
        serverSelectionTimeoutMS: 10000,
      });
    })()
      .then((mongooseInstance) => mongooseInstance)
      .catch((err) => {
        // Reset so a transient outage does not poison every later request
        // (matters on long-lived instances and serverless warm starts).
        cached.promise = null;
        cached.conn = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
}
