import bcrypt from "bcryptjs";

const DEFAULT_BCRYPT_ROUNDS = 10;

function getBcryptRounds(): number {
  const parsed = Number(process.env.BCRYPT_ROUNDS ?? DEFAULT_BCRYPT_ROUNDS);
  if (!Number.isInteger(parsed) || parsed < 8 || parsed > 14) {
    return DEFAULT_BCRYPT_ROUNDS;
  }
  return parsed;
}

export async function hashPassword(plainPassword: string): Promise<string> {
  return bcrypt.hash(plainPassword, getBcryptRounds());
}

export async function verifyPassword(
  plainPassword: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(plainPassword, passwordHash);
}
