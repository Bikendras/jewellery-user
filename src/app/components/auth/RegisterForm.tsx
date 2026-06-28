"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useRegisterUserMutation } from "@/features/auth/authApi";
import { Eye, EyeOff } from "lucide-react";
import Loader from "../ui/Loader";
import { extractApiMessage } from "@/services/baseApi";

const PASSWORD_MIN = 8;
const PASSWORD_MAX = 30;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function RegisterForm() {
  const router = useRouter();
  const [registerUser, { isLoading }] = useRegisterUserMutation();

  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [successText, setSuccessText] = useState("");
  const [errorText, setErrorText] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);

  const [errors, setErrors] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    password: "",
  });

  const titleCase = (value: string) =>
    value
      .split(" ")
      .map((w) => (w ? w.charAt(0).toUpperCase() + w.slice(1) : ""))
      .join(" ");

  const validateForm = () => {
    const newErrors = {
      firstName: "",
      lastName: "",
      phone: "",
      email: "",
      password: "",
    };

    let isValid = true;

    // First name validation
    if (!firstName.trim()) {
      newErrors.firstName = "First name is required";
      isValid = false;
    }

    // Last name validation
    if (!lastName.trim()) {
      newErrors.lastName = "Last name is required";
      isValid = false;
    }

    // Email validation
    const trimmedEmail = email.trim().toLowerCase();

    if (!trimmedEmail) {
      newErrors.email = "Email is required";
      isValid = false;
    } else if (trimmedEmail.length > 254) {
      newErrors.email = "Email is too long";
      isValid = false;
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      newErrors.email = "Please enter a valid email";
      isValid = false;
    }
    // Phone validation (10 digits)
    const cleanedPhone = phone.replace(/\D/g, "");

    if (!cleanedPhone) {
      newErrors.phone = "Phone number is required";
      isValid = false;
    } else if (!/^\d{10}$/.test(cleanedPhone)) {
      newErrors.phone = "Phone number must be 10 digits";
      isValid = false;
    }

    // Password validation
    if (!password) {
      newErrors.password = "Password is required";
      isValid = false;
    } else if (/\s/.test(password)) {
      newErrors.password = "Password must not contain spaces";
      isValid = false;
    } else if (password.length < PASSWORD_MIN) {
      newErrors.password = `Password must be at least ${PASSWORD_MIN} characters`;
      isValid = false;
    } else if (password.length > PASSWORD_MAX) {
      newErrors.password = `Password must be at most ${PASSWORD_MAX} characters`;
      isValid = false;
    } else {
      const hasUppercase = /[A-Z]/.test(password);
      const hasLowercase = /[a-z]/.test(password);
      const hasNumber = /\d/.test(password);
      const hasSpecialChar = /[@$!%*?&^#()_+\-=[\]{};':"\\|,.<>/?]/.test(password);

      if (!hasUppercase || !hasLowercase || !hasNumber || !hasSpecialChar) {
        newErrors.password = "Uppercase, lowercase, number & special character required";
        isValid = false;
      }
    }

    setErrors(newErrors);
    return isValid;
  };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isValid = validateForm();
    if (!isValid) return;
    setErrorText("");
    setSuccessText("");
    const parseApiError = (thrown: unknown) => {
      const error = thrown as {
        data?: unknown;
        response?: { data?: unknown };
        message?: string;
      };
      const payload = error?.data ?? error?.response?.data ?? thrown;
      const apiMsg = extractApiMessage(payload);
      return apiMsg ?? error?.message ?? "Sign up failed";
    };

    const digits = phone.replace(/\D/g, "");

    const name = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ").trim() || undefined;

    const country = "India";
    const countryCode = "+91";

    try {
      const res= await registerUser({
        origPhoneInput: `+91${digits}`,
        phone: digits,
        country,
        countryCode,
        password,
        name,
        email: email.trim().toLowerCase(),
      }).unwrap();
      setSuccessText(res.message)
      // router.push("/login");
    } catch (err) {
      setErrorText(parseApiError(err));
    }
  };

  return (
    <>
      {isLoading && <Loader/>}

      <h2 className="heading-font text-4xl text-secondary font-light mb-3">Sign Up</h2>

      <p className="text-text-secondary text-base mb-12">Begin your private jewellery journey.</p>

      <form className="space-y-7" onSubmit={(e) => void onSubmit(e)} autoComplete="off">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 items-start">
          {/* First Name */}
          <div className="flex flex-col">
            <input
              type="text"
              placeholder="First Name"
              autoComplete="off"
              className={`w-full border-b bg-transparent py-4 outline-none rounded-xl ${
                errors.firstName ? "border-red-500" : "border-secondary/20"
              }`}
              value={firstName}
              onChange={(e) => {
                setFirstName(titleCase(e.target.value));
                if (errors.firstName) {
                  setErrors((prev) => ({ ...prev, firstName: "" }));
                }
              }}
            />
            {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>}
          </div>

          {/* Last Name */}
          <div className="flex flex-col">
            <input
              type="text"
              placeholder="Last Name"
              autoComplete="off"
              className={`w-full border-b bg-transparent py-4 outline-none rounded-xl ${
                errors.lastName ? "border-red-500" : "border-secondary/20"
              }`}
              value={lastName}
              onChange={(e) => {
                setLastName(titleCase(e.target.value));
                if (errors.lastName) {
                  setErrors((prev) => ({ ...prev, lastName: "" }));
                }
              }}
            />
            {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>}
          </div>
        </div>

        {/* Phone */}
        <div>
          <input
            type="tel"
            inputMode="numeric"
            pattern="[0-9]*"
            maxLength={10}
            placeholder="Phone Number"
            autoComplete="off"
            className={`w-full border-b bg-transparent py-4 outline-none rounded-xl ${
              errors.phone ? "border-red-500" : "border-secondary/20"
            }`}
            value={phone}
            onChange={(e) => {
              const cleaned = e.target.value.replace(/\D/g, "").slice(0, 10);
              setPhone(cleaned);
              if (errors.phone) {
                setErrors((prev) => ({ ...prev, phone: "" }));
              }
            }}
          />
          {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
        </div>

        {/* Email */}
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
              setEmail(e.target.value.trimStart());
              if (errors.email) {
                setErrors((prev) => ({ ...prev, email: "" }));
              }
            }}
          />
          {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
        </div>

        {/* Password */}
        <div className="relative">
          <input
            type={passwordVisible ? "text" : "password"}
            placeholder="Password"
            autoComplete="off"
            // minLength={PASSWORD_MIN}
            // maxLength={PASSWORD_MAX}
            className={`w-full border-b bg-transparent py-4 outline-none rounded-xl ${
              errors.password ? "border-red-500" : "border-secondary/20"
            }`}
            value={password}
            onChange={(e) => {
              setPassword(e.target.value.replace(/\s/g, ""));
              if (errors.password) {
                setErrors((prev) => ({ ...prev, password: "" }));
              }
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
          {errors.password && <p className="text-red-500 text-sm mt-1">{errors.password}</p>}
        </div>

        {/* ERROR TEXT */}
        {errorText ? <p className="text-red-600 text-sm mb-2">{errorText}</p> : null}
        {successText ? <p className="text-secondary text-sm mb-2">{successText}</p> : null}
        <button
          type="submit"
          disabled={isLoading}
          className="w-full h-14 bg-secondary text-white tracking-[2px] cursor-pointer btn-hover disabled:cursor-not-allowed disabled:opacity-70 rounded-xl"
        >
          {isLoading ? "Creating..." : "Create Account"}
        </button>

        <p className="text-center text-sm text-text-secondary">
          Already have an account?{" "}
          <Link href="/login" className="text-secondary font-medium">
            Login
          </Link>
        </p>
      </form>
    </>
  );
}
