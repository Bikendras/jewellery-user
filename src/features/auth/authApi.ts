import { baseApi } from "@/services/baseApi";

type OtpRequest = {
  phone: string;
  type?: "send" | "resend";
};

type OtpRequestResponse = {
  success: boolean;
  message: string;
};

type RegisterRequest = {
  origPhoneInput: string;
  phone: string;
  country: string;
  countryCode: string;
  password: string;
  name?: string;
  email?: string;
};

type RegisterResponse = {
  success: boolean;
  message: string;
};

type VerifyOtpRequest = {
  phone: string;
  otp: string;
};

type VerifyOtpResponse = {
  token: string;
  cashOnDelivery: boolean;
  user: {
    phone: string;
    name: string;
    id?: string;
    email?: string;
    emailVerified?: boolean;
    profilePic?: string;
    phoneVerified?: boolean;
  };
};

type LoginRequest = {
  email: string;
  password: string;
  fcmToken?: string;
};

type LoginResponse = VerifyOtpResponse;

type LogoutResponse = { success?: boolean };

type ForgotPasswordRequest = {
  email: string;
};

type ForgotPasswordResponse = {
  success: boolean;
  message: string;
};

type VerifyResetTokenRequest = {
  reset_token: string;
};

type VerifyResetTokenResponse = {
  success: boolean;
  message: string;
  email?: string;
};

type ResetPasswordRequest = {
  reset_token: string;
  password: string;
};

type ResetPasswordResponse = {
  success: boolean;
  message: string;
};

type BackendForgotPasswordResponse = {
  success?: boolean;
  message?: string;
};

type BackendAuthUser = {
  name?: string;
  phone?: string;
  origPhoneInput?: string;
  access_token?: string;
  id?: string;
  email?: string;
  emailVerified?: boolean;
  profilePic?: string;
  phoneVerified?: boolean;
  cashOnDelivery?: boolean;
};

type BackendOtpResponse = {
  error?: boolean;
  messagge?: string;
  cashOnDelivery?: boolean;
  user?: BackendAuthUser;
};

export const authApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    requestOtp: builder.mutation<OtpRequestResponse, OtpRequest>({
      queryFn: async (body, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/sendOtp",
          method: "POST",
          data: {
            phone: body.phone,
            type: body.type ?? "send",
          },
        });

        if ("error" in result) {
          return {
            error: result.error ?? {
              status: 500,
              data: "Unable to send OTP",
            },
          };
        }

        const response = result.data as BackendOtpResponse;
        if (response.error) {
          return {
            error: {
              status: 400,
              data: response.messagge ?? "Unable to send OTP",
            },
          };
        }

        return {
          data: {
            success: true,
            message: response.messagge ?? "OTP sent successfully",
          },
        };
      },
      invalidatesTags: ["Auth"],
    }),
    registerUser: builder.mutation<RegisterResponse, RegisterRequest>({
      queryFn: async (body, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/register",
          method: "POST",
          data: body,
        });

        if ("error" in result) {
          return {
            error: result.error ?? {
              status: 500,
              data: "Registration failed",
            },
          };
        }

        const response = result.data as BackendOtpResponse;
        if (response.error) {
          return {
            error: {
              status: 400,
              data: response.messagge ?? "Registration failed",
            },
          };
        }

        return {
          data: {
            success: true,
            message: response.messagge ?? "Registration successful",
          },
        };
      },
      invalidatesTags: ["Auth"],
    }),
    verifyOtp: builder.mutation<VerifyOtpResponse, VerifyOtpRequest>({
      queryFn: async (body, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/verifyOtp",
          method: "POST",
          data: {
            phone: body.phone,
            otp: body.otp,
          },
        });

        if ("error" in result) {
          return {
            error: result.error ?? {
              status: 500,
              data: "OTP verification failed",
            },
          };
        }

        const response = result.data as BackendOtpResponse;
        if (response.error || !response.user?.access_token) {
          return {
            error: {
              status: 400,
              data: response.messagge ?? "Invalid OTP",
            },
          };
        }

        const cashOnDelivery =
          response.cashOnDelivery ?? response.user?.cashOnDelivery ?? true;

        return {
          data: {
            token: response.user.access_token,
            cashOnDelivery,
            user: {
              phone: response.user.origPhoneInput ?? response.user.phone ?? body.phone,
              name: response.user.name ?? "Aurelia Customer",
              id: response.user.id ? String(response.user.id) : undefined,
              email: response.user.email,
              emailVerified: response.user.emailVerified,
              profilePic: response.user.profilePic,
              phoneVerified: response.user.phoneVerified,
            },
          },
        };
      },
      invalidatesTags: ["Auth"],
    }),

    loginUser: builder.mutation<LoginResponse, LoginRequest>({
      queryFn: async (body, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/loginuser",
          method: "POST",
          data: body,
        });

        if ("error" in result) {
          return {
            error: result.error ?? {
              status: 500,
              data: "Login failed",
            },
          };
        }

        const response = result.data as BackendOtpResponse;
        if (response.error || !response.user?.access_token) {
          return {
            error: {
              status: 401,
              data: response.messagge ?? "Incorrect email or password",
            },
          };
        }

        const cashOnDelivery =
          response.cashOnDelivery ?? response.user?.cashOnDelivery ?? true;

        return {
          data: {
            token: response.user.access_token,
            cashOnDelivery,
            user: {
              phone: response.user.origPhoneInput ?? response.user.phone ?? "",
              name: response.user.name ?? "Aurelia Customer",
              id: response.user.id ? String(response.user.id) : undefined,
              email: response.user.email,
              emailVerified: response.user.emailVerified,
              profilePic: response.user.profilePic,
              phoneVerified: response.user.phoneVerified,
            },
          },
        };
      },
      invalidatesTags: ["Auth", "Profile", "Orders"],
    }),

    forgotPassword: builder.mutation<ForgotPasswordResponse, ForgotPasswordRequest>({
      queryFn: async (body, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/forgotpasswordcustomer",
          method: "POST",
          data: { email: body.email.trim().toLowerCase() },
          silent: true,
        });

        if ("error" in result) {
          return {
            error: result.error ?? {
              status: 500,
              data: "Unable to send reset email",
            },
          };
        }

        const response = result.data as BackendForgotPasswordResponse;
        if (!response.success) {
          return {
            error: {
              status: 400,
              data: response.message ?? "Email not registered",
            },
          };
        }

        return {
          data: {
            success: true,
            message: response.message ?? "recovery email sent",
          },
        };
      },
    }),

    verifyResetToken: builder.query<VerifyResetTokenResponse, VerifyResetTokenRequest>({
      queryFn: async ({ reset_token }, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/verifyCustomerResetToken",
          method: "GET",
          params: { reset_token },
          silent: true,
        });

        if ("error" in result) {
          return {
            error: result.error ?? {
              status: 403,
              data: "password reset link is invalid or has expired",
            },
          };
        }

        const response = result.data as BackendForgotPasswordResponse & { email?: string };
        if (!response.success) {
          return {
            error: {
              status: 403,
              data: response.message ?? "password reset link is invalid or has expired",
            },
          };
        }

        return {
          data: {
            success: true,
            message: response.message ?? "password reset link a-ok",
            email: response.email,
          },
        };
      },
    }),

    resetPassword: builder.mutation<ResetPasswordResponse, ResetPasswordRequest>({
      queryFn: async (body, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/resetPasswordCustomer",
          method: "PUT",
          data: {
            reset_token: body.reset_token,
            password: body.password,
          },
          silent: true,
        });

        if ("error" in result) {
          return {
            error: result.error ?? {
              status: 500,
              data: "Unable to reset password",
            },
          };
        }

        const response = result.data as BackendForgotPasswordResponse;
        if (!response.success) {
          return {
            error: {
              status: 403,
              data: response.message ?? "password reset link is invalid or has expired",
            },
          };
        }

        return {
          data: {
            success: true,
            message: response.message ?? "password updated",
          },
        };
      },
      invalidatesTags: ["Auth"],
    }),

    logoutUser: builder.mutation<LogoutResponse, void>({
      queryFn: async (_body, _api, _extraOptions, baseQuery) => {
        const result = await baseQuery({
          url: "/users/logoutUser",
          method: "GET",
        });

        if ("error" in result) {
          // Even if backend call fails, client can still clear local session.
          return { data: { success: false } };
        }
        return { data: { success: true } };
      },
      invalidatesTags: ["Auth", "Profile", "Orders"],
    }),
  }),
});

export const {
  useRequestOtpMutation,
  useRegisterUserMutation,
  useVerifyOtpMutation,
  useLoginUserMutation,
  useForgotPasswordMutation,
  useVerifyResetTokenQuery,
  useResetPasswordMutation,
  useLogoutUserMutation,
} = authApi;
