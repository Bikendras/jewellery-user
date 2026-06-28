"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useFormik } from "formik";
import * as yup from "yup";
import {
  MapPin,
  Pencil,
  Plus,
  Home,
  BadgeCheck,
} from "lucide-react";

import { useAppSelector } from "@/hooks/useAppSelector";
import {
  useGetAddressesQuery,
  useGetStatesMasterQuery,
  useManageAddressMutation,
  useManageAddressUpdateMutation,
  type AddressItem,
} from "@/features/profile/profileApi";

const INDIA_COUNTRY = { name: "India", code2: "IN" };
import {
  fetchPincodeDetails,
  isValidCityName,
  isValidIndiaPin,
  resolveStateFromName,
  sanitizeCityName,
  sanitizeIndiaPin,
  titleCaseWords,
} from "@/lib/indiaShippingUtils";

function stateLabel(s: AddressItem["state"]) {
  if (!s) return "";
  if (typeof s === "string") return s;
  return s.name ?? "";
}

function asObjectId(value?: string): string | undefined {
  if (!value) return undefined;
  const trimmed = value.trim();
  return /^[a-fA-F0-9]{24}$/.test(trimmed) ? trimmed : undefined;
}

function isIndiaCountry(country?: string) {
  return (country ?? "").trim().toLowerCase() === "india";
}

type AddressFormValues = {
  title: string;
  firstName: string;
  lastName: string;
  country: string;
  countryCode: string;
  phoneNumber: string;
  pinCode: string;
  city: string;
  address: string;
  landmark: string;
  nickName: string;
  defaultAddress: boolean;
  state: string;
};

const emptyForm: AddressFormValues = {
  title: "",
  firstName: "",
  lastName: "",
  country: "India",
  countryCode: "IN",
  phoneNumber: "",
  pinCode: "",
  city: "",
  address: "",
  landmark: "",
  nickName: "",
  defaultAddress: false,
  state: "",
};

const addressSchema = yup.object({
  nickName: yup.string().trim().required("Label is required"),
  firstName: yup.string().trim().required("First name is required"),
  lastName: yup.string().trim().required("Last name is required"),
  phoneNumber: yup
    .string()
    .trim()
    .matches(/^\d{10}$/, "Phone must be 10 digits")
    .required("Phone is required"),
  country: yup.string().trim().required("Country is required"),
  countryCode: yup.string().trim().required("Country code is required"),
  state: yup
    .string()
    .trim()
    .required("Please select a state")
    .test("valid-state-id", "Please select a valid state", function (val) {
      const country = this.parent.country as string | undefined;
      if (!isIndiaCountry(country)) return Boolean(val?.trim());
      return /^[a-fA-F0-9]{24}$/.test(val ?? "");
    }),
  city: yup
    .string()
    .trim()
    .required("City is required")
    .test("city-letters", "City must contain only letters", (val) => isValidCityName(val ?? "")),
  pinCode: yup
    .string()
    .trim()
    .required("PIN is required")
    .test("pin-format", "PIN must be 6 digits", function (val) {
      const country = this.parent.country as string | undefined;
      if (isIndiaCountry(country)) return isValidIndiaPin(val ?? "");
      return /^\d{5,6}$/.test(val ?? "");
    }),
  address: yup.string().trim().required("Street address is required"),
  landmark: yup.string().trim(),
  title: yup.string().trim(),
  defaultAddress: yup.boolean(),
});

type Props = {
  compact?: boolean;
};

export default function ProfileAddressesManager({ compact }: Props) {
  const isAuthenticated = useAppSelector(
    (state) => state.auth.isAuthenticated
  );

  const { data: states = [] } = useGetStatesMasterQuery();

  const { data: addresses = [], isLoading: addrLoading } =
    useGetAddressesQuery(undefined, {
      skip: !isAuthenticated,
    });

  const [manageAddr] = useManageAddressMutation();
  const [updateAddr] = useManageAddressUpdateMutation();

  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const lastPinLookupRef = useRef("");
  const prevStatesCountRef = useRef(0);

  const formik = useFormik<AddressFormValues>({
    initialValues: emptyForm,
    validationSchema: addressSchema,
    onSubmit: async (values, helpers) => {
      try {
        const payload = {
          ...values,
          countryCode: values.countryCode || INDIA_COUNTRY.code2,
          country: INDIA_COUNTRY.name,
          state: asObjectId(values.state),
        };

        if (editingId) {
          await updateAddr({ id: editingId, data: payload }).unwrap();
        } else {
          await manageAddr(payload).unwrap();
        }

        setShowForm(false);
        setEditingId(null);

        helpers.resetForm({
          values: emptyForm,
        });
      } catch {
      } finally {
        helpers.setSubmitting(false);
      }
    },
  });

  const indiaSelected = true;

  const stateOptions = useMemo(
    () =>
      states.map((item) => ({
        value: String(item._id),
        label: item.name ?? "",
      })),
    [states],
  );

  const fieldClass = (field: keyof AddressFormValues) =>
    `h-11 md:h-12 w-full rounded-xl border bg-white px-3 md:px-4 text-sm outline-none transition-all duration-300 focus:border-secondary focus:ring-4 focus:ring-[#C89B5A]/10 ${
      formik.touched[field] && formik.errors[field]
        ? "border-red-400 focus:border-red-500"
        : "border-secondary/20"
    }`;

  const textareaClass = (field: keyof AddressFormValues) =>
    `w-full rounded-xl border bg-white px-3 md:px-4 py-2.5 md:py-3 text-sm outline-none resize-none transition-all duration-300 focus:border-secondary ${
      formik.touched[field] && formik.errors[field]
        ? "border-red-400 focus:border-red-500"
        : "border-secondary/20"
    }`;

  const FieldError = ({ field }: { field: keyof AddressFormValues }) =>
    formik.touched[field] && formik.errors[field] ? (
      <p className="mt-1 text-xs text-red-500">{formik.errors[field]}</p>
    ) : null;

  useEffect(() => {
    if (!showForm) return;
    if (formik.values.country !== INDIA_COUNTRY.name) {
      void formik.setFieldValue("country", INDIA_COUNTRY.name);
    }
    if (formik.values.countryCode !== INDIA_COUNTRY.code2) {
      void formik.setFieldValue("countryCode", INDIA_COUNTRY.code2);
    }
  }, [showForm, formik.values.country, formik.values.countryCode, formik.setFieldValue]);

  useEffect(() => {
    if (states.length > 0 && prevStatesCountRef.current === 0) {
      lastPinLookupRef.current = "";
    }
    prevStatesCountRef.current = states.length;
  }, [states.length]);

  useEffect(() => {
    if (!showForm || !indiaSelected) return;
    const pin = sanitizeIndiaPin(formik.values.pinCode);
    if (pin.length !== 6) return;
    if (lastPinLookupRef.current === pin) return;

    let cancelled = false;
    void (async () => {
      const details = await fetchPincodeDetails(pin);
      if (cancelled || !details) return;
      if (sanitizeIndiaPin(formik.values.pinCode) !== pin) return;

      lastPinLookupRef.current = pin;
      const resolvedState = resolveStateFromName(states, details.stateName);

      if (details.cities[0]) {
        void formik.setFieldValue("city", details.cities[0]);
      }
      if (resolvedState?.stateId) {
        void formik.setFieldValue("state", resolvedState.stateId);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [formik.values.pinCode, states, indiaSelected, showForm, formik.setFieldValue]);

  const startEdit = (a: AddressItem) => {
    setEditingId(a._id);
    setShowForm(true);
    lastPinLookupRef.current = sanitizeIndiaPin(a.pinCode ?? "");

    formik.setValues({
      title: a.title ?? "",
      firstName: a.firstName ?? "",
      lastName: a.lastName ?? "",
      country: a.country ?? "India",
      countryCode: a.countryCode ?? "IN",
      phoneNumber: a.phoneNumber ?? "",
      pinCode: a.pinCode ?? "",
      city: a.city ?? "",
      address: a.address ?? "",
      landmark: a.landmark ?? "",
      nickName: a.nickName ?? "",
      defaultAddress: Boolean(a.defaultAddress),
      state:
        typeof a.state === "object" && a.state
          ? String(a.state._id)
          : (a.state as string) ?? "",
    });

    formik.setTouched({});
  };

  const startNew = () => {
    setEditingId(null);
    lastPinLookupRef.current = "";

    formik.resetForm({
      values: emptyForm,
    });

    setShowForm(true);
  };

  return (
    <section
      className={`
        rounded-xl
        
        bg-white
        shadow-[0_10px_40px_rgba(182,146,94,0.06)]
        ${compact ? "p-2 sm:p-2" : "p-4 sm:p-6"}
      `}
    >
      {/* HEADER */}
      <div className="flex items-start justify-between gap-3 md:gap-4">
        <div>
          <h2 className="heading-font text-lg md:text-2xl text-text-primary">
            Addresses
          </h2>

          <p className="mt-0.5 md:mt-1 text-xs md:text-sm text-text-secondary">
            Add or edit delivery addresses for faster checkout.
          </p>
        </div>

        <button
          type="button"
          onClick={() => startNew()}
          className="
            inline-flex items-center gap-1.5 md:gap-2
            shrink-0
            rounded-full
            border border-secondary/20
            bg-[#FFFCF8]
            px-3 py-1.5 md:px-4 md:py-2
            text-xs font-medium
            transition-all duration-300
            hover:-translate-y-0.5
            hover:bg-[#F8F3EC] cursor-pointer
          "
        >
          <Plus className="h-3.5 w-3.5 md:h-4 md:w-4" />
          <span>Add</span>
        </button>
      </div>

      {/* EMPTY */}
      {addrLoading ? (
        <div className="mt-5 md:mt-8 h-24 animate-pulse rounded-xl bg-[#F8F5F1]" />
      ) : addresses.length === 0 && !showForm ? (
        <div
          className="
            mt-4 md:mt-5
            rounded-xl md:rounded-[24px]
            border border-secondary/20
            bg-[#FFFCF8]
            p-5 md:p-10
            text-center
          "
        >
          <div className="mx-auto flex h-12 w-12 md:h-16 md:w-16 items-center justify-center rounded-full bg-[#F7EFE3]">
            <MapPin className="h-5 w-5 md:h-7 md:w-7 text-secondary" />
          </div>

          <p className="mt-2 md:mt-4 text-xs md:text-sm text-text-secondary">
            No saved addresses yet.
          </p>
        </div>
      ) : (
        <ul className="mt-4 md:mt-5 grid gap-3 md:gap-4">
          {addresses.map((a) => (
            <li
              key={a._id}
              className="
                group
                rounded-xl md:rounded-[24px]
                border border-secondary/20
                bg-gradient-to-br from-white to-[#FFFCF8]
                p-3 md:p-5
                transition-all duration-300
                hover:-translate-y-1
                hover:shadow-[0_14px_35px_rgba(182,146,94,0.08)]
              "
            >
              <div className="flex flex-col gap-3 md:gap-5 sm:flex-row sm:items-start sm:justify-between">
                {/* LEFT */}
                <div className="flex gap-3 md:gap-4 min-w-0">
                  <div className="flex h-10 w-10 md:h-12 md:w-12 shrink-0 items-center justify-center rounded-full bg-[#F6EFE3]">
                    <Home className="h-4 w-4 md:h-5 md:w-5 text-secondary" />
                  </div>

                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5 md:gap-2 justify-between md:justify-left">
                      <p className="text-sm md:text-base truncate text-text-primary">
                        {a.nickName || a.title || "Address"}
                      </p>

                      {a.defaultAddress ? (
                        <span
                          className="
                            inline-flex items-center gap-1
                            rounded-full
                            bg-[#F8EFE0]
                            px-2 py-0.5 md:px-2.5 md:py-1
                            text-[10px] md:text-xs
                            font-semibold
                            tracking-[1.5px]
                            text-secondary
                            shrink-0
                          "
                        >
                          <BadgeCheck className="h-2.5 w-2.5 md:h-3 md:w-3" />
                          Default
                        </span>
                      ) : null}
                    </div>

                    <p className="mt-1 md:mt-2 text-xs md:text-sm font-medium text-text-primary">
                      {[a.firstName, a.lastName]
                        .filter(Boolean)
                        .join(" ")}
                    </p>

                    <p className="mt-1 md:mt-2 text-xs md:text-sm leading-relaxed md:leading-7 text-text-primary">
                      {[a.address, a.city, a.pinCode]
                        .filter(Boolean)
                        .join(", ")}

                      {stateLabel(a.state)
                        ? ` · ${stateLabel(a.state)}`
                        : ""}
                    </p>

                    {a.phoneNumber ? (
                      <p className="mt-1 md:mt-2 text-xs tracking-wide text-text-primary">
                        {a.phoneNumber}
                      </p>
                    ) : null}
                  </div>
                </div>

                {/* EDIT BTN */}
                <button
                  type="button"
                  onClick={() => startEdit(a)}
                  className="
                    inline-flex items-center justify-center gap-1.5 md:gap-2
                    self-end md:self-start
                    rounded-full
                    border border-secondary/20
                    bg-white
                    px-3 py-1.5 md:px-4 md:py-2
                    text-xs font-medium
                    transition-all duration-300
                  hover:bg-secondary/10 cursor-pointer
                  "
                >
                  <Pencil className="h-3 w-3 md:h-3.5 md:w-3.5" />
                  <span className="hidden md:inline">Edit</span>
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {/* FORM */}
      {showForm ? (
        <div
          className="
            mt-4 md:mt-6
            rounded-xl md:rounded-xl
            border border-secondary/20
            bg-[#FFFCF9]
            p-3 sm:p-7
            shadow-[0_10px_35px_rgba(182,146,94,0.05)]
          "
        >
          <h3 className="heading-font text-lg md:text-2xl text-text-primary">
            {editingId ? "Edit Address" : "New Address"}
          </h3>

          <form
            className="mt-4 md:mt-6 grid gap-3 md:gap-4 sm:grid-cols-2"
            onSubmit={formik.handleSubmit}
          >
            {(
              [
                ["nickName", "Label *"],
                ["title", "Title"],
                ["firstName", "First name *"],
                ["lastName", "Last name *"],
              ] as const
            ).map(([key, label]) => (
              <div key={key}>
                <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                  {label}
                </label>
                <input
                  type="text"
                  name={key}
                  value={formik.values[key]}
                  onChange={formik.handleChange}
                  onBlur={formik.handleBlur}
                  className={fieldClass(key)}
                />
                <FieldError field={key} />
              </div>
            ))}

            <div>
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                Phone *
              </label>
              <input
                type="tel"
                name="phoneNumber"
                inputMode="numeric"
                maxLength={10}
                value={formik.values.phoneNumber}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/\D/g, "").slice(0, 10);
                  void formik.setFieldValue("phoneNumber", cleaned);
                }}
                onBlur={formik.handleBlur}
                className={fieldClass("phoneNumber")}
              />
              <FieldError field="phoneNumber" />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                Street address *
              </label>
              <textarea
                name="address"
                value={formik.values.address}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                rows={3}
                className={textareaClass("address")}
              />
              <FieldError field="address" />
            </div>

            <div>
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                PIN / ZIP *
              </label>
              <input
                type="text"
                name="pinCode"
                inputMode="numeric"
                maxLength={6}
                value={formik.values.pinCode}
                onChange={(e) => {
                  const cleaned = indiaSelected
                    ? sanitizeIndiaPin(e.target.value)
                    : e.target.value.replace(/\D/g, "").slice(0, 6);
                  if (cleaned.length < 6) lastPinLookupRef.current = "";
                  void formik.setFieldValue("pinCode", cleaned);
                }}
                onBlur={formik.handleBlur}
                className={fieldClass("pinCode")}
              />
              <FieldError field="pinCode" />
            </div>

            <div>
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                Country *
              </label>
              <input
                type="text"
                name="country"
                value={INDIA_COUNTRY.name}
                readOnly
                disabled
                className={`${fieldClass("country")} cursor-not-allowed bg-[#F8F5F1] text-text-secondary`}
              />
              <FieldError field="country" />
            </div>

            <div>
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                State *
              </label>
              <select
                name="state"
                value={formik.values.state}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className={fieldClass("state")}
              >
                <option value="">
                  {stateOptions.length ? "Select state" : "No states available"}
                </option>
                {stateOptions.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
              <FieldError field="state" />
            </div>

            <div>
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                City *
              </label>
              <input
                type="text"
                name="city"
                value={formik.values.city}
                onChange={(e) => {
                  void formik.setFieldValue(
                    "city",
                    titleCaseWords(sanitizeCityName(e.target.value)),
                  );
                }}
                onBlur={formik.handleBlur}
                className={fieldClass("city")}
              />
              <FieldError field="city" />
            </div>

            <div>
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                Country code
              </label>
              <input
                name="countryCode"
                value={formik.values.countryCode}
                readOnly
                className={`${fieldClass("countryCode")} bg-[#F8F5F1] text-text-secondary`}
              />
              <FieldError field="countryCode" />
            </div>

            {/* LANDMARK */}
            <div className="sm:col-span-2">
              <label className="mb-1.5 md:mb-2 block text-xs tracking-wide text-text-secondary">
                Landmark
              </label>

              <input
                name="landmark"
                value={formik.values.landmark}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                className="
                  h-11 md:h-12 w-full
                  rounded-xl
                  border border-secondary/20
                  bg-white
                  px-3 md:px-4
                  text-sm
                  outline-none
                  focus:border-secondary
                "
              />
            </div>

            {/* CHECKBOX */}
            <label className="flex cursor-pointer items-center gap-2 md:gap-3 sm:col-span-2">
              <input
                type="checkbox"
                name="defaultAddress"
                checked={formik.values.defaultAddress}
                onChange={formik.handleChange}
                className="h-4 w-4 rounded-xl border-secondary/20"
              />

              <span className="text-xs md:text-sm text-text-secondary">
                Set as default address
              </span>
            </label>

            {/* BUTTONS */}
            <div className="sm:col-span-2 mt-2 md:mt-3 flex gap-2 md:gap-3">
              <button
                type="submit"
                disabled={formik.isSubmitting}
                className="btn-hover flex-1
                   bg-secondary text-white
                  px-3 py-2.5
                  rounded-xl
                  text-sm font-medium
                  whitespace-nowrap
                   
                  disabled:opacity-60
                "
              >
                {formik.isSubmitting
                  ? "Saving..."
                  : editingId
                  ? "Update Address"
                  : "Save Address"}
              </button>

              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);

                  formik.resetForm({
                    values: emptyForm,
                  });
                }}
                className="
                  inline-flex h-11 md:h-12 flex-1 items-center justify-center
                  rounded-xl
                  border border-secondary/20
                  bg-white
                  px-4
                  text-sm font-medium
                  whitespace-nowrap
                  text-text-primary
                  transition-all duration-300
                  hover:bg-secondary/10 cursor-pointer
                "
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      ) : null}
    </section>
  );
}