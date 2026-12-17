import {
  mutationOptions,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useCallback } from "react";

import {
  login,
  logout,
  register,
  resendVerificationEmail,
  verifyEmail,
} from "./api";
import type {
  LoginRequest,
  LoginResponse,
  RegisterRequest,
  RegisterResponse,
} from "./api";
import { sessionOptions } from "./queries";

export const registerMutationOptions = mutationOptions<
  RegisterResponse,
  Error,
  RegisterRequest
>({
  mutationFn: (payload) => register(payload),
  mutationKey: ["auth", "register"],
});

export const loginMutationOptions = mutationOptions<
  LoginResponse,
  Error,
  LoginRequest
>({
  mutationFn: (payload) => login(payload),
  mutationKey: ["auth", "login"],
});

export const logoutMutationOptions = mutationOptions<unknown, Error, undefined>(
  {
    mutationFn: () => logout(),
    mutationKey: ["auth", "logout"],
  }
);

export const useLogout = () => {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutateAsync } = useMutation({
    ...logoutMutationOptions,
    onSuccess: () => {
      queryClient.invalidateQueries(sessionOptions);
      router.refresh();
    },
  });

  return useCallback(() => mutateAsync(undefined), [mutateAsync]);
};

export const resendVerificationEmailMutationOptions = mutationOptions<
  undefined,
  Error,
  string
>({
  mutationFn: async (email): Promise<undefined> => {
    await resendVerificationEmail(email);
    return undefined;
  },
  mutationKey: ["auth", "resend-verification"],
});

export const verifyEmailMutationOptions = mutationOptions<
  undefined,
  Error,
  string
>({
  mutationFn: async (token): Promise<undefined> => {
    await verifyEmail(token);
    return undefined;
  },
  mutationKey: ["auth", "verify-email"],
});

export const useResendVerificationEmail = () => {
  const { mutateAsync } = useMutation(resendVerificationEmailMutationOptions);

  return mutateAsync;
};

export const useVerifyEmail = () => {
  const { mutateAsync } = useMutation(verifyEmailMutationOptions);

  return mutateAsync;
};
