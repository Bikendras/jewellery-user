"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { Camera, Loader2 } from "lucide-react";
import { useAppDispatch } from "@/hooks/useAppDispatch";
import { setUserFromProfile } from "@/features/auth/authSlice";
import { resolveMediaUrl } from "@/features/products/productMapper";
import {
  normalizeProfileUploadPath,
  useGetMyDetailsQuery,
  useSendVerificationEmailMutation,
  useUpdateCustomerNameMutation,
  useUpdateProfilePicMutation,
  useUploadProfileImageMutation,
} from "@/features/profile/profileApi";
import Loader from "../ui/Loader";

type Props = {
  compact?: boolean;
};

export default function ProfilePersonalEditor({ compact }: Props) {
  const dispatch = useAppDispatch();
  const { data, isLoading, refetch } = useGetMyDetailsQuery();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  const [updateName, { isLoading: savingName }] =
    useUpdateCustomerNameMutation();

  const [sendEmail, { isLoading: savingEmail }] =
    useSendVerificationEmailMutation();

  const [updatePic] = useUpdateProfilePicMutation();

  const [uploadFile, { isLoading: uploading }] =
    useUploadProfileImageMutation();

  useEffect(() => {
    if (!data) return;

    setName(data.name ?? "");
    setEmail(data.email ?? "");

    dispatch(
      setUserFromProfile({
        name: data.name,
        phone: data.origPhoneInput ?? "",
        email: data.email,
        emailVerified: data.emailVerified,
        profilePic: data.profilePic,
        phoneVerified: data.phoneVerified,
        id: data._id ? String(data._id) : undefined,
      })
    );
  }, [data, dispatch]);

  const picUrl = resolveMediaUrl(data?.profilePic);

  const nameDirty = name.trim() !== (data?.name ?? "").trim();

  const emailDirty = email.trim() !== (data?.email ?? "").trim();

  const handleSaveName = async () => {
    const trimmed = name.trim();

    if (!trimmed || !nameDirty) return;

    try {
      await updateName({ name: trimmed }).unwrap();

      dispatch(setUserFromProfile({ name: trimmed }));

      refetch();
    } catch {}
  };

  const handleSaveEmail = async () => {
    const trimmed = email.trim();

    if (!trimmed || !emailDirty) return;

    try {
      const res = await sendEmail({ email: trimmed }).unwrap();

      if (res.success === false) return;

      refetch();
    } catch {}
  };

  const handlePickPhoto = async (file: File | null) => {
    if (!file) return;

    try {
      const { path } = await uploadFile(file).unwrap();

      const image = normalizeProfileUploadPath(path);

      await updatePic({ image }).unwrap();

      dispatch(setUserFromProfile({ profilePic: image }));

      refetch();
    } catch {}
  };

  if (isLoading && !data) {
    return (
      <div className="flex justify-center py-14">
        <Loader2 className="h-8 w-8 animate-spin text-secondary" />
      </div>
    );
  }

  return (
    <>
      {(savingName || uploading) && <Loader text={savingName ? "Saving your name..." : "Uploading photo..."} />}
      <div
        className={`
          rounded-xl
          
          bg-white
          shadow-[0_10px_40px_rgba(0,0,0,0.03)]
          ${compact ? "p-2 sm:p-6" : "p-4 sm:p-8"}
        `}
      >
      {/* HEADER */}
      <div className="pb-3 md:pb-5 border-b border-secondary/20">
        <h2
          className={`tracking-tight text-text-primary ${
            compact ? "text-base md:text-lg" : "text-lg md:text-xl"
          }`}
        >
          Personal Information
        </h2>

        <p className="mt-1 md:mt-2 text-xs md:text-sm text-text-secondary leading-relaxed">
          Name and email sync with your Aurelia account. Phone is verified at
          login.
        </p>
      </div>

      {/* MAIN */}
      <div
        className={`
          mt-3 md:mt-7
          flex flex-col gap-4 md:gap-8
          ${compact ? "lg:flex-row" : "lg:flex-row lg:items-start"}
        `}
      >
        {/* PROFILE IMAGE */}
        <div className="relative shrink-0 mx-auto lg:mx-0">
          <div
            className={`
              relative overflow-hidden
              rounded-[50%]
              border border-secondary/20
            bg-background
              shadow-[0_6px_24px_rgba(0,0,0,0.04)]
              ${
                compact
                  ? "h-20 w-20 md:h-[110px] md:w-[110px]"
                  : "h-20 w-20 md:h-[130px] md:w-[130px]"
              }
            `}
          >
            {picUrl ? (
              <Image
                src={picUrl}
                alt=""
                fill
                className="object-cover rounded-xl"
                sizes="140px"
              />
            ) : (
              <div className="grid h-full place-items-center text-xl md:text-4xl font-medium text-secondary">
                {(name || data?.name || "?").charAt(0).toUpperCase()}
              </div>
            )}
          </div>

          {/* CAMERA BUTTON */}
          <label
            className="
              absolute bottom-0 -right-0.5 md:top-18 md:-right-1
              grid h-7 w-7 md:h-10 md:w-10 cursor-pointer place-items-center
              rounded-full
              bg-secondary
              text-white
              shadow-lg
              transition-all duration-300
              hover:scale-105
            "
          >
            <input
              type="file"
              accept="image/jpeg,image/jpg,image/png"
              className="hidden"
              onChange={(e) =>
                void handlePickPhoto(e.target.files?.[0] ?? null)
              }
              disabled={uploading}
            />

            {uploading ? (
              <Loader2 className="h-3 w-3 md:h-4 md:w-4 animate-spin" />
            ) : (
              <Camera className="h-3 w-3 md:h-4 md:w-4" />
            )}
          </label>
        </div>

        {/* FORM CONTENT */}
        <div className="flex-1 min-w-0 space-y-4 md:space-y-6">
          {/* PHONE */}
          <div
            className="
              rounded-xl md:rounded-[22px]
              border border-secondary/20
              bg-background
              p-3 md:p-4
            "
          >
            <label className="mb-1.5 md:mb-2 block text-xs md:text-sm tracking-[2px] text-text-secondary">
              Mobile
            </label>

            <div
              className="
                flex items-center justify-between gap-3
                rounded-xl
                border border-secondary/20
                bg-white
                px-3 py-2.5 md:px-4 md:py-3
              "
            >
              <span className="text-sm text-text-primary">
                {data?.origPhoneInput ?? "—"}
              </span>

              {data?.phoneVerified ? (
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 md:px-2.5 md:py-1 text-xs md:text-sm font-medium text-emerald-600">
                  Verified
                </span>
              ) : null}
            </div>

            <p className="mt-1.5 md:mt-2 text-xs md:text-sm leading-relaxed text-text-secondary">
              Phone number can&rsquo;t be edited here because it is your verified
              login number.
            </p>
          </div>

          {/* NAME */}
          <div>
            <label className="mb-1.5 md:mb-2 block text-xs md:text-sm tracking-[2px] text-text-secondary">
              Full Name
            </label>

            <div className="flex items-center gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="
                  flex-1
                  h-11 md:h-12
                  rounded-xl md:rounded-xl
                  border border-secondary/20
                  bg-white
                  px-3 md:px-4
                  text-sm
                  text-text-primary
                  outline-none
                  transition-all
                  focus:border-secondary
                  focus:ring-4
                  focus:ring-[#C8A96B]/10
                "
              />

              <button
                type="button"
                onClick={() => void handleSaveName()}
                disabled={savingName || !nameDirty || !name.trim()}
                className="
                  shrink-0
                  h-11 md:h-12
                  px-4 md:px-6
                  rounded-xl md:rounded-xl
                  bg-secondary
                  text-sm
                  font-medium
                  text-white
                  btn-hover
                  disabled:opacity-50 cursor-pointer
                  whitespace-nowrap
                "
              >
                {savingName ? "Saving..." : "Save"}
              </button>
            </div>
          </div>

          {/* EMAIL */}
          <div>
            <label className="mb-1.5 md:mb-2 block text-xs md:text-sm tracking-[2px] text-text-secondary">
              Email Address
            </label>

            <div
              className="
                rounded-xl md:rounded-xl
                border border-secondary/20
              bg-background
                px-3 py-2.5 md:px-4 md:py-3
              "
            >
              <input
                type="email"
                value={email}
                readOnly
                placeholder="you@email.com"
                className="
                  w-full
                  bg-transparent
                  rounded-xl
                  text-sm
                  text-text-primary
                  outline-none
                  cursor-not-allowed
                "
              />
            </div>

            {data?.emailVerified ? (
              <p className="mt-1.5 md:mt-2 text-xs font-medium text-emerald-600">
                Email verified
              </p>
            ) : (
              <p className="mt-1.5 md:mt-2 text-xs text-text-secondary">
                Email can&rsquo;t be edited from the user panel.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
    </>
  );
}