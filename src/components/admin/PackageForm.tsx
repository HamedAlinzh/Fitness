"use client";

import { useActionState } from "react";
import { AlertCircle, Check, Plus, Save } from "lucide-react";
import {
  createPackage,
  updatePackage,
  type PackageFormState,
} from "@/lib/actions/packages";
import { PACKAGE_LIMITS, parseFeatures } from "@/lib/packages";

const fieldClass =
  "w-full rounded-xl border border-red-100 px-4 py-2.5 text-sm outline-none focus:border-red-400";

export type PackageFormValues = {
  id: string;
  title: string;
  description: string;
  periodLabel: string;
  priceToman: number;
  features: string;
  titleEn: string;
  descriptionEn: string;
  periodLabelEn: string;
  featuresEn: string;
};

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-xs font-medium text-ink-700">
        {label}
      </label>
      {children}
      {hint && <p className="text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

/**
 * One form for every field of a plan, in both languages. Used to edit an existing plan
 * (`plan` given) and to add a new one (`plan` omitted) — the same fields, so the two can't
 * drift apart. A new plan's form is keyed by the page so it comes back empty after saving.
 */
export default function PackageForm({ plan }: { plan?: PackageFormValues }) {
  const editing = Boolean(plan);
  const [state, action, pending] = useActionState<PackageFormState, FormData>(
    editing ? updatePackage : createPackage,
    undefined
  );
  const k = plan?.id ?? "new";
  const L = PACKAGE_LIMITS;

  return (
    <form action={action} className="flex flex-col gap-5">
      {plan && <input type="hidden" name="id" value={plan.id} />}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="عنوان پلن" htmlFor={`title-${k}`}>
          <input
            id={`title-${k}`}
            name="title"
            required
            maxLength={L.title}
            defaultValue={plan?.title}
            className={fieldClass}
          />
        </Field>
        <Field
          label="مدت یا نوع پلن"
          htmlFor={`period-${k}`}
          hint="هر متنی می‌شود: «۱۲ جلسه»، «۸ جلسه»، «۲۰ روزه»، «ماهانه»…"
        >
          <input
            id={`period-${k}`}
            name="periodLabel"
            required
            maxLength={L.periodLabel}
            defaultValue={plan?.periodLabel}
            className={fieldClass}
          />
        </Field>
      </div>

      <Field label="توضیحات" htmlFor={`desc-${k}`}>
        <textarea
          id={`desc-${k}`}
          name="description"
          rows={2}
          maxLength={L.description}
          defaultValue={plan?.description}
          className={`${fieldClass} resize-y leading-7`}
        />
      </Field>

      <Field
        label="ویژگی‌ها — هر خط یک مورد"
        htmlFor={`features-${k}`}
      >
        <textarea
          id={`features-${k}`}
          name="features"
          rows={4}
          defaultValue={parseFeatures(plan?.features ?? "[]").join("\n")}
          className={`${fieldClass} resize-y leading-7`}
        />
      </Field>

      <Field
        label="قیمت به تومان"
        htmlFor={`price-${k}`}
        hint="جداکننده‌ها مهم نیستند."
      >
        <input
          id={`price-${k}`}
          name="priceToman"
          type="text"
          inputMode="numeric"
          dir="ltr"
          required
          defaultValue={plan?.priceToman}
          className={`${fieldClass} sm:w-56`}
        />
      </Field>

      <fieldset className="flex flex-col gap-4 rounded-2xl border border-red-100 p-4">
        <legend className="px-2 text-sm font-bold text-ink-900">
          نسخه‌ی انگلیسی (اختیاری)
        </legend>
        <p className="text-xs text-ink-500">
          هر بخشی که خالی بماند، در سایت انگلیسی متن فارسی نمایش داده می‌شود.
        </p>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Plan name" htmlFor={`title-en-${k}`}>
            <input
              id={`title-en-${k}`}
              name="titleEn"
              dir="ltr"
              maxLength={L.title}
              defaultValue={plan?.titleEn}
              className={fieldClass}
            />
          </Field>
          <Field label="Period (e.g. 12 sessions, 20 days)" htmlFor={`period-en-${k}`}>
            <input
              id={`period-en-${k}`}
              name="periodLabelEn"
              dir="ltr"
              maxLength={L.periodLabel}
              defaultValue={plan?.periodLabelEn}
              className={fieldClass}
            />
          </Field>
        </div>
        <Field label="Description" htmlFor={`desc-en-${k}`}>
          <textarea
            id={`desc-en-${k}`}
            name="descriptionEn"
            dir="ltr"
            rows={2}
            maxLength={L.description}
            defaultValue={plan?.descriptionEn}
            className={`${fieldClass} resize-y leading-7`}
          />
        </Field>
        <Field
          label="Features — one per line"
          htmlFor={`features-en-${k}`}
          hint="اگر خالی بماند، ویژگی‌های فارسی نمایش داده می‌شود."
        >
          <textarea
            id={`features-en-${k}`}
            name="featuresEn"
            dir="ltr"
            rows={4}
            defaultValue={parseFeatures(plan?.featuresEn ?? "[]").join("\n")}
            className={`${fieldClass} resize-y leading-7`}
          />
        </Field>
      </fieldset>

      <div className="flex flex-wrap items-center gap-3">
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-full bg-red-500 px-6 py-2.5 text-sm font-bold text-white transition-colors hover:bg-red-600 disabled:opacity-60"
        >
          {editing ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          {pending ? "در حال ذخیره…" : editing ? "ذخیره" : "افزودن پلن"}
        </button>
        {state?.error && (
          <p className="flex items-center gap-2 text-xs font-semibold text-red-700">
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            {state.error}
          </p>
        )}
        {state?.success && (
          <p className="flex items-center gap-2 text-xs font-semibold text-green-700">
            <Check className="h-3.5 w-3.5 shrink-0" />
            {state.success}
          </p>
        )}
      </div>
    </form>
  );
}
