"use client";

import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useLoginUserMutation } from "@/features/auth/authApi";
import { extractApiMessage } from "@/services/baseApi";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { logout as logoutAction, setCredentials } from "@/features/auth/authSlice";
import { baseApi } from "@/services/baseApi";
import { productApi } from "@/features/products/productApi";
import { clearClientSession } from "@/lib/clientSession";
import { consumeLoginReturnPath } from "@/lib/loginRedirect";
import { getCustomerFcmToken } from "@/lib/userFirebaseMessaging";
import Loader from "../ui/Loader";

const EMAIL_MIN = 8;
const EMAIL_MAX = 30;
const PASSWORD_MIN = 8;
const PASSWORD_MAX = 30;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginForm() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const [loginUser, { isLoading }] = useLoginUserMutation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorText, setErrorText] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [errors, setErrors] = useState({ email: "", password: "" });

  const validateForm = () => {
    const next = { email: "", password: "" };
    let isValid = true;
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      next.email = "Email is required";
      isValid = false;
    } else if (trimmedEmail.length < EMAIL_MIN) {
      next.email = `Email must be at least ${EMAIL_MIN} characters`;
      isValid = false;
    } else if (trimmedEmail.length > EMAIL_MAX) {
      next.email = `Email must be at most ${EMAIL_MAX} characters`;
      isValid = false;
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      next.email = "Please enter a valid email";
      isValid = false;
    }

    if (!password) {
      next.password = "Password is required";
      isValid = false;
    } else if (/\s/.test(password)) {
      next.password = "Password must not contain spaces";
      isValid = false;
    } else if (password.length < PASSWORD_MIN) {
      next.password = `Password must be at least ${PASSWORD_MIN} characters`;
      isValid = false;
    } else if (password.length > PASSWORD_MAX) {
      next.password = `Password must be at most ${PASSWORD_MAX} characters`;
      isValid = false;
    }

    setErrors(next);
    return isValid;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorText("");
    if (!validateForm()) return;

    const trimmedEmail = email.trim();

    const parseApiError = (thrown: unknown) => {
      const error = thrown as {
        data?: unknown;
        response?: { data?: unknown };
        message?: string;
      };
      const payload = error?.data ?? error?.response?.data ?? thrown;
      const apiMsg = extractApiMessage(payload);
      return apiMsg ?? error?.message ?? "Login failed";
    };

    try {
      dispatch(logoutAction());
      clearClientSession();

      const fcmToken = await getCustomerFcmToken().catch(() => "");
      const res = await loginUser({
        email: trimmedEmail,
        password,
        ...(fcmToken ? { fcmToken } : {}),
      }).unwrap();

      // Persist token client-side as a fallback when cross-site cookies don't stick.
      // (Backend also sets `access_token_user` cookie.)
      if (typeof document !== "undefined" && res.token) {
        document.cookie = `access_token_user=${encodeURIComponent(res.token)}; path=/; samesite=lax`;
        document.cookie = `auth_token=${encodeURIComponent(res.token)}; path=/; samesite=lax`;
      }

      dispatch(
        setCredentials({
          user: res.user,
          token: res.token,
          cashOnDelivery: res.cashOnDelivery,
        }),
      );

      dispatch(baseApi.util.resetApiState());
      await dispatch(
        productApi.endpoints.getProducts.initiate(undefined, { forceRefetch: true }),
      ).unwrap();

      router.push(consumeLoginReturnPath("/"));
    } catch (err) {
      setErrorText(parseApiError(err));
    }
  };

  return (
    <>
      {isLoading && <Loader />}

      <h2 className="heading-font text-4xl text-secondary font-light mb-3">Sign In</h2>

      <p className="text-text-secondary text-base mb-12">
        Welcome back to your private collection.
      </p>

      <form className="space-y-8" autoComplete="off" noValidate onSubmit={(e) => void onSubmit(e)}>
        <div>
          <input
            type="email"
            placeholder="Email Address"
            autoComplete="off"
            className={`w-full border-b bg-transparent py-4 outline-none rounded-xl ${
              errors.email ? "border-red-500" : "border-secondary/20"
            }`}
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (errors.email) setErrors((prev) => ({ ...prev, email: "" }));
              if (errorText) setErrorText("");
            }}
          />
          {errors.email ? <p className="mt-1 text-sm text-red-500">{errors.email}</p> : null}
        </div>

        <div className="relative">
          <input
            type={passwordVisible ? "text" : "password"}
            placeholder="Password"
            autoComplete="off"
            className={`w-full border-b bg-transparent py-4 pr-11 outline-none rounded-xl ${
              errors.password ? "border-red-500" : "border-secondary/20"
            }`}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value.replace(/\s/g, ""));
              if (errors.password) setErrors((prev) => ({ ...prev, password: "" }));
              if (errorText) setErrorText("");
            }}
          />
          <button
            type="button"
            onClick={() => setPasswordVisible((v) => !v)}
            aria-label={passwordVisible ? "Hide password" : "Show password"}
            className="absolute right-0 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center text-text-secondary hover:text-secondary cursor-pointer rounded-xl"
          >
            {passwordVisible ? (
              <EyeOff size={20} strokeWidth={1.75} />
            ) : (
              <Eye size={20} strokeWidth={1.75} />
            )}
          </button>
          {errors.password ? <p className="mt-1 text-sm text-red-500">{errors.password}</p> : null}
        </div>

        {/* FORGOT PASSWORD */}
        <div className="-mt-4 text-left">
          <Link
            href="/forgot-password"
            className="text-sm text-secondary cursor-pointer hover:underline"
          >
            Forgot Password?
          </Link>
        </div>

        {/* ERROR TEXT */}
        {errorText ? <p className="text-red-600 text-sm mb-2">{errorText}</p> : null}

        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-14 bg-secondary text-white tracking-[2px]   mt-4 cursor-pointer btn-hover rounded-xl disabled:cursor-not-allowed disabled:opacity-70"
        >
          {isLoading ? "Logging in..." : "Login"}
        </button>

        <p className="text-center text-sm text-text-secondary pt-2">
          Don&apos;t have an account?{" "}
          <Link href="/register" className="text-secondary font-medium">
            Create Account
          </Link>
        </p>
      </form>
    </>
  );
}
