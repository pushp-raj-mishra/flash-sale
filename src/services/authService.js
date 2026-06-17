import bcrypt from "bcrypt";
import { createUser, getUserByUsername } from "../repositories/authRepo.js";

export async function register(username, password) {
  const passwordHash = await bcrypt.hash(password, 10);
  return createUser(username, passwordHash);
}

export async function login(username, password) {
  const user = await getUserByUsername(username, password);
  if (!user) {
    throw new Error("invalid credentials");
  }
  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    throw new Error("invalid credentials");
  }
  return user;
}
