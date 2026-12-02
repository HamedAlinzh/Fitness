"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { revalidatePublicSite } from "@/lib/revalidate";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/dal";
import { parsePriceToman } from "@/lib/orders";
import { PACKAGE_LIMITS } from "@/lib/packages";

/**
 * Admin-only. Like every other action under the admin panel, each one calls
 * `requireAdmin()` itself — Server Actions are public HTTP endpoints and the layout is
 * not the security boundary (see CLAUDE.md).
 */

export type PackageFormState = { error?: string; success?: string } | undefined;

function lines(raw: FormDataEntryValue | null): string[] {
  return String(raw ?? "")
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

type ParsedPackage =
  | { error: string }
  | {
      data: {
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
    };

/** Reads and validates every plan field, Persian and English, from one form. */
function parsePackageForm(formData: FormData): ParsedPackage {
  const text = (name: string) => String(formData.get(name) ?? "").trim();

  const title = text("title");
  const periodLabel = text("periodLabel");
  if (!title) return { error: "عنوان پلن را وارد کن." };
  if (!periodLabel) return { error: "مدت پلن را وارد کن (مثلاً «۱۲ جلسه»)." };

  const price = parsePriceToman(text("priceToman"));
  if (!price.ok) {
    return {
      error:
        price.reason === "empty"
          ? "مبلغ را وارد کن."
          : price.reason === "too-large"
            ? "مبلغ غیرعادی بزرگ است — احتمالاً یک صفر اضافه خورده."
            : "مبلغ معتبر نیست.",
    };
  }

  const description = text("description");
  const titleEn = text("titleEn");
  const descriptionEn = text("descriptionEn");
  const periodLabelEn = text("periodLabelEn");
  const features = lines(formData.get("features"));
  const featuresEn = lines(formData.get("featuresEn"));

  const L = PACKAGE_LIMITS;
  const tooLong =
    title.length > L.title ||
    titleEn.length > L.title ||
    description.length > L.description ||
    descriptionEn.length > L.description ||
    periodLabel.length > L.periodLabel ||
    periodLabelEn.length > L.periodLabel ||
    features.length > L.features ||
    featuresEn.length > L.features ||
    [...features, ...featuresEn].some((f) => f.length > L.feature);
  if (tooLong) return { error: "یکی از متن‌ها از حد مجاز طولانی‌تر است." };

  return {
    data: {
      title,
      description,
      periodLabel,
      priceToman: price.value,
      features: JSON.stringify(features),
      titleEn,
      descriptionEn,
      periodLabelEn,
      featuresEn: JSON.stringify(featuresEn),
    },
  };
}

function refresh() {
  // Public pages read plans directly, so they have to pick the change up immediately.
  revalidatePublicSite();
  revalidatePath("/admin/packages");
  revalidatePath("/admin/orders");
}

/**
 * Saves every field of one plan. The English fields are optional: a blank one falls back
 * to the Persian text on /en (see `localizePackage`).
 */
export async function updatePackage(
  _prev: PackageFormState,
  formData: FormData
): Promise<PackageFormState> {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "پلن مشخص نیست." };

  const parsed = parsePackageForm(formData);
  if ("error" in parsed) return parsed;

  const updated = await prisma.package
    .update({ where: { id }, data: parsed.data })
    .catch(() => null);
  if (!updated) return { error: "پلن پیدا نشد." };

  refresh();
  return { success: `«${updated.title}» ذخیره شد.` };
}

/** Adds a plan. New plans start without the "پیشنهادی" badge. */
export async function createPackage(
  _prev: PackageFormState,
  formData: FormData
): Promise<PackageFormState> {
  await requireAdmin();

  const parsed = parsePackageForm(formData);
  if ("error" in parsed) return parsed;

  await prisma.package.create({ data: { ...parsed.data, type: "ONLINE" } });

  refresh();
  // Post/Redirect/Get: a refresh must not create the plan a second time, and the
  // redirect re-renders the page so the empty "new plan" form comes back blank.
  redirect(`/admin/packages?added=${Date.now()}`);
}

/**
 * Deletes a plan. A plan with payment links can't go: invoices must keep pointing at
 * what was sold, so the coach is told to rename it instead.
 */
export async function deletePackage(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const orders = await prisma.order.count({ where: { packageId: id } });
  if (orders > 0) redirect("/admin/packages?error=has-orders");

  await prisma.package.delete({ where: { id } }).catch(() => null);

  refresh();
  redirect(`/admin/packages?deleted=${Date.now()}`);
}

/**
 * Moves the "پیشنهادی" badge. Exactly one plan can carry it, so setting it on one plan
 * clears it everywhere else in the same transaction — two highlighted cards next to each
 * other reads as a bug.
 */
export async function setHighlightedPackage(formData: FormData) {
  await requireAdmin();

  const id = String(formData.get("id") ?? "");
  if (!id) return;

  const target = await prisma.package.findUnique({
    where: { id },
    select: { highlighted: true },
  });
  if (!target) return;

  await prisma.$transaction([
    prisma.package.updateMany({ data: { highlighted: false } }),
    // Clicking the badge on the plan that already has it turns it off entirely.
    ...(target.highlighted
      ? []
      : [prisma.package.update({ where: { id }, data: { highlighted: true } })]),
  ]);

  revalidatePublicSite();
  revalidatePath("/admin/packages");
}
