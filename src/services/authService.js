import { promisify } from "node:util";
import { randomBytes, randomUUID, scrypt, timingSafeEqual, createHash } from "node:crypto";
import { integerEnv } from "../config/env.js";
import { query, withTransaction } from "../db/index.js";

const scryptAsync = promisify(scrypt);
const SESSION_DAYS = integerEnv("SESSION_DAYS", { fallback: 30, min: 1, max: 90 });
const MAX_EMAIL_LENGTH = 254;
const MAX_PASSWORD_LENGTH = 256;
// Fixed dummy hash so unknown-email logins run the same scrypt verify as
// wrong-password logins, preventing timing-based email enumeration.
const DUMMY_PASSWORD_HASH = `scrypt$${"0".repeat(32)}$${"0".repeat(128)}`;

function normalizeEmail(value) {
  return String(value || "").trim().toLowerCase();
}

function validateEmail(email) {
  return email.length <= MAX_EMAIL_LENGTH && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

async function hashPassword(password) {
  const salt = randomBytes(16).toString("hex");
  const derived = await scryptAsync(password, salt, 64);
  return `scrypt$${salt}$${Buffer.from(derived).toString("hex")}`;
}

async function verifyPassword(password, stored) {
  if (password.length > MAX_PASSWORD_LENGTH) return false;
  const [scheme, salt, hex] = String(stored || "").split("$");
  if (scheme !== "scrypt" || !salt || !hex) return false;
  const derived = Buffer.from(await scryptAsync(password, salt, 64));
  const expected = Buffer.from(hex, "hex");
  return expected.length === derived.length && timingSafeEqual(expected, derived);
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function publicUser(row) {
  return {
    id: row.id,
    email: row.email,
    createdAt: row.created_at
  };
}

async function createSession(userId, execute = query) {
  const token = randomBytes(32).toString("base64url");
  const sessionId = `ses_${randomUUID().replaceAll("-", "")}`;
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);

  await execute(
    `INSERT INTO sessions (id, user_id, token_hash, expires_at)
     VALUES ($1, $2, $3, $4)`,
    [sessionId, userId, hashToken(token), expiresAt]
  );

  return { token, expiresAt };
}

export async function registerUser({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = String(password || "");

  if (!validateEmail(normalizedEmail)) {
    const error = new Error("valid_email_required");
    error.statusCode = 400;
    throw error;
  }
  if (normalizedPassword.length < 10 || normalizedPassword.length > MAX_PASSWORD_LENGTH) {
    const error = new Error("password_must_be_between_10_and_256_characters");
    error.statusCode = 400;
    throw error;
  }

  const userId = `usr_${randomUUID().replaceAll("-", "")}`;
  const passwordHash = await hashPassword(normalizedPassword);

  try {
    return await withTransaction(async (client) => {
      const result = await client.query(
        `INSERT INTO users (id, email, password_hash)
         VALUES ($1, $2, $3)
         RETURNING id, email, created_at`,
        [userId, normalizedEmail, passwordHash]
      );
      const session = await createSession(userId, client.query.bind(client));
      return { user: publicUser(result.rows[0]), session };
    });
  } catch (error) {
    if (error.code === "23505") {
      const conflict = new Error("email_already_registered");
      conflict.statusCode = 409;
      throw conflict;
    }
    throw error;
  }
}

export async function loginUser({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const normalizedPassword = String(password || "");
  if (!validateEmail(normalizedEmail) || normalizedPassword.length > MAX_PASSWORD_LENGTH) {
    const error = new Error("invalid_email_or_password");
    error.statusCode = 401;
    throw error;
  }

  const result = await query(
    `SELECT id, email, password_hash, created_at
     FROM users WHERE LOWER(email) = $1 LIMIT 1`,
    [normalizedEmail]
  );

  const row = result.rows[0];
  const passwordOk = await verifyPassword(
    normalizedPassword,
    row ? row.password_hash : DUMMY_PASSWORD_HASH
  );
  if (!row || !passwordOk) {
    const error = new Error("invalid_email_or_password");
    error.statusCode = 401;
    throw error;
  }

  await query("DELETE FROM sessions WHERE expires_at <= NOW()");
  const session = await createSession(row.id);
  return { user: publicUser(row), session };
}

function sessionToken(req) {
  const auth = req.headers.authorization;
  if (typeof auth !== "string") return null;
  // Stored session tokens are issued by createSession as base64url.
  return /^Bearer[ \t]+([A-Za-z0-9_-]{1,512})$/i.exec(auth)?.[1] ?? null;
}

export async function authenticateRequest(req) {
  const token = sessionToken(req);
  if (!token) return null;

  const result = await query(
    `SELECT u.id, u.email, u.created_at
     FROM sessions s
     JOIN users u ON u.id = s.user_id
     WHERE s.token_hash = $1 AND s.expires_at > NOW()
     LIMIT 1`,
    [hashToken(token)]
  );

  return result.rows[0] ? publicUser(result.rows[0]) : null;
}

export async function logoutRequest(req) {
  const token = sessionToken(req);
  if (!token) return;
  await query("DELETE FROM sessions WHERE token_hash = $1", [hashToken(token)]);
}
