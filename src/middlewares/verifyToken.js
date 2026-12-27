import { createRemoteJWKSet, jwtVerify } from "jose";
import mongoose from "mongoose";
import { env } from "../config/env.js";
import { createHttpError } from "../utils/apiResponse.js";
import { User } from "../modules/user/user.model.js";

let jwksResolver = null;

function getJwks() {
  if (!env.jwtJwksUrl) {
    throw createHttpError(500, "JWT_JWKS_URL is not configured", "AUTH_CONFIG_ERROR");
  }
  if (!jwksResolver) {
    jwksResolver = createRemoteJWKSet(new URL(env.jwtJwksUrl));
  }
  return jwksResolver;
}

export async function verifyToken(req, res, next) {
  try {
    const authHeader = req.headers.authorization || "";
    if (!authHeader.startsWith("Bearer ")) {
      return next(createHttpError(401, "Missing or malformed Bearer token", "UNAUTHORIZED"));
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return next(createHttpError(401, "Empty token", "UNAUTHORIZED"));
    }

    const verifyOptions = {};
    if (env.jwtIssuer) verifyOptions.issuer = env.jwtIssuer;
    if (env.jwtAudience) verifyOptions.audience = env.jwtAudience;

    const { payload } = await jwtVerify(token, getJwks(), verifyOptions);

    const email = (payload.email || "").toLowerCase().trim();
    // BetterAuth `sub` is not always a Mongo ObjectId; findById on a
    // non-ObjectId string throws CastError and masks the real outcome.
    let userDoc = null;
    if (email) {
      userDoc = await User.findOne({ email }).lean();
    }
    if (!userDoc && payload.sub && mongoose.isValidObjectId(payload.sub)) {
      userDoc = await User.findById(payload.sub).lean();
    }

    if (!userDoc) {
      return next(createHttpError(401, "User record not found", "UNAUTHORIZED"));
    }

    req.authPayload = payload;
    req.user = {
      _id: String(userDoc._id),
      name: userDoc.name || payload.name || "",
      email: (userDoc.email || email).toLowerCase(),
      image: userDoc.image || "",
      role: userDoc.role || "user",
      phone: userDoc.phone || "",
      district: userDoc.district || "",
      address: userDoc.address || "",
      farmName: userDoc.farmName || "",
      isVerified: Boolean(userDoc.isVerified),
    };

    return next();
  } catch (err) {
    if (err.statusCode) return next(err);
    return next(createHttpError(401, "Invalid or expired JWT token", "INVALID_TOKEN"));
  }
}
