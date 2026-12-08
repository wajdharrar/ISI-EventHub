import type { User } from "../user";

export interface LoginUserResponse {
  user: User;
  authenticated: boolean;
  message: string;
}