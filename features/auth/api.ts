import { cache } from "react";

import { api } from "@/lib/ky";

import type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  RegisterRequest,
  RegisterResponse,
} from "./types";

export type {
  LoginRequest,
  LoginResponse,
  MeResponse,
  RegisterRequest,
  RegisterResponse,
} from "./types";

export const register = async (
  payload: RegisterRequest
): Promise<RegisterResponse> => {
  await api.get("auth/methods");
  return api
    .post("auth/register", {
      json: payload,
    })
    .json<RegisterResponse>();
};

export const login = async (payload: LoginRequest): Promise<LoginResponse> => {
  await api.get("auth/methods");
  return api
    .post("auth/login", {
      json: payload,
    })
    .json<LoginResponse>();
};

export const logout = (): Promise<unknown> => api.post("auth/logout");

export const me = async (): Promise<MeResponse | null> => {
  try {
    const response = await api.get("auth/me");
    return response.json<MeResponse | null>();
  } catch {
    return null;
  }
};

export const clientAuth = cache(me);

export const resendVerificationEmail = async (email: string): Promise<void> => {
  await api.post("auth/resend-verification", {
    json: {
      email,
    },
  });
};

export const verifyEmail = async (token: string): Promise<void> => {
  await api.post("auth/verify-email", { json: { token } });
};
