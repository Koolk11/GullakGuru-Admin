import { createHash, randomBytes, randomInt } from 'node:crypto';
import bcrypt from 'bcryptjs';

export const hashText = (value) => createHash('sha256').update(value).digest('hex');

export const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

export const generateOtp = () => String(randomInt(0, 1_000_000)).padStart(6, '0');

export const hashPassword = async (password) => bcrypt.hash(String(password || ''), 10);

export const verifyPassword = async (password, passwordHash) =>
  bcrypt.compare(String(password || ''), String(passwordHash || ''));

export const generateSessionToken = () => randomBytes(32).toString('hex');
