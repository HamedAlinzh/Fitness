import { Star, Trash2 } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth/dal";
import { deletePackage, setHighlightedPackage } from "@/lib/actions/packages";
import PackageForm from "@/components/admin/PackageForm";
import { cn } from "@/lib/cn";

export default async function AdminPackagesPage({
  searchParams,
}: {
  searchParams: Promise<{ added?: string; deleted?: string; error?: string }>;
}) {
  await requireAdmin();
  const { added, deleted, error } = await searchParams;

  const packages = await prisma.package.findMany({
    orderBy: [{ priceToman: "asc" }, { createdAt: "asc" }],
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-3xl border border-red-100 bg-white p-6">
        <h2 className="text-base font-bold text-ink-900">پلن‌ها</h2>
        <p className="mt-1 text-sm leading-7 text-ink-500">
          هر پلن را کامل ویرایش کن (عنوان، توضیحات، مدت، ویژگی‌ها، قیمت و نسخه‌ی
          انگلیسی) یا پلن تازه اضافه کن. تغییرات بلافاصله روی سایت اعمال می‌شود.
        </p>
        {added && <p className="mt-3 text-sm font-semibold text-green-700">پلن تازه اضافه شد.</p>}
        {deleted && <p className="mt-3 text-sm font-semibold text-green-700">پلن حذف شد.</p>}
        {error === "has-orders" && (
          <p className="mt-3 text-sm font-semibold text-red-700">
            این پلن لینک پرداخت دارد و حذف نمی‌شود؛ به‌جای حذف، عنوان یا قیمتش را
            عوض کن.
          </p>
        )}
      </div>

      {packages.map((pkg) => {
        return (
          <article
            key={pkg.id}
            className={cn(
              "flex flex-col gap-4 rounded-3xl border bg-white p-6",
              pkg.highlighted ? "border-red-400 ring-1 ring-red-200" : "border-red-100"
            )}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-ink-900">{pkg.title}</span>
                <span className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-600">
                  {pkg.periodLabel}
                </span>
              </div>

              <form action={setHighlightedPackage}>
                <input type="hidden" name="id" value={pkg.id} />
                <button
                  type="submit"
                  className={cn(
                    "inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition-colors",
                    pkg.highlighted
                      ? "bg-red-500 text-white hover:bg-red-600"
                      : "border border-red-200 text-red-600 hover:bg-red-50"
                  )}
                >
                  <Star
                    className="h-3.5 w-3.5"
                    fill={pkg.highlighted ? "currentColor" : "none"}
                  />
                  {pkg.highlighted ? "پیشنهادی" : "پیشنهادی کن"}
                </button>
              </form>
            </div>

            <PackageForm plan={pkg} />

            <form
              action={deletePackage}
              className="border-t border-red-100 pt-4"
            >
              <input type="hidden" name="id" value={pkg.id} />
              <button
                type="submit"
                className="inline-flex items-center gap-2 text-xs font-semibold text-red-700 hover:underline"
              >
                <Trash2 className="h-3.5 w-3.5" />
                حذف این پلن
              </button>
            </form>
          </article>
        );
      })}

      <section className="rounded-3xl border border-dashed border-red-300 bg-white p-6">
        <h2 className="mb-4 text-base font-bold text-ink-900">پلن جدید</h2>
        <PackageForm key={added ?? "new"} />
      </section>
    </div>
  );
}
