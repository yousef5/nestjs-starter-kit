import { hash, compare } from 'bcryptjs';

const DEFAULT_SALT_ROUNDS = 12;

export async function hashValue(
  value: string,
  saltRounds: number = DEFAULT_SALT_ROUNDS,
): Promise<string> {
  return hash(value, saltRounds);
}

export async function compareHash(
  value: string,
  hashedValue: string,
): Promise<boolean> {
  return compare(value, hashedValue);
}
