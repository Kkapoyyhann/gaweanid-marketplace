'use client';

import dynamic from 'next/dynamic';
import { useRouter } from 'next/navigation';
import { useMemo, useState, type FormEvent } from 'react';

import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Textarea,
  cn,
} from '@gaweanid/ui';
import { CreateJobInputSchema, type Urgency } from '@gaweanid/types';
import { jobPostingSuccessHref } from '@/lib/routes';

const LocationMapPicker = dynamic(
  () =>
    import('./location-map-picker').then((mod) => ({
      default: mod.LocationMapPicker,
    })),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-72 w-full items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-sm text-muted-foreground"
        aria-busy="true"
      >
        Memuat peta…
      </div>
    ),
  }
);

export interface JobPostingFormCategory {
  id: string;
  name: string;
  slug: string;
}

export interface JobPostingFormProps {
  categories: JobPostingFormCategory[];
  initialCategoryId?: string;
}

interface UrgencyOption {
  label: string;
  value: Urgency;
  description: string;
}

const URGENCY_OPTIONS: UrgencyOption[] = [
  { label: 'Segera', value: 'urgent', description: 'Sangat mendesak' },
  { label: 'Hari Ini', value: 'normal', description: 'Hari ini' },
  { label: 'Minggu Ini', value: 'normal', description: 'Dalam minggu ini' },
  { label: 'Fleksibel', value: 'low', description: 'Bisa kapan saja' },
];

type FieldError = string | undefined;

interface FormErrors {
  title?: FieldError;
  description?: FieldError;
  category_id?: FieldError;
  location?: FieldError;
  address_text?: FieldError;
  budget_min?: FieldError;
  budget_max?: FieldError;
  urgency?: FieldError;
}

function parseOptionalInt(value: string): number | undefined {
  const trimmed = value.trim();
  if (trimmed === '') return undefined;
  const num = Number(trimmed);
  return Number.isFinite(num) ? Math.round(num) : NaN;
}

export function JobPostingForm({ categories, initialCategoryId }: JobPostingFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState<string>(initialCategoryId ?? categories[0]?.id ?? '');
  const [addressText, setAddressText] = useState('');
  const [location, setLocation] = useState<{ lat: number; lng: number } | undefined>(
    undefined
  );
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  // Default selection: "Hari Ini" → normal (index 1)
  const [urgencyIndex, setUrgencyIndex] = useState<number>(1);

  const [errors, setErrors] = useState<FormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedUrgency = useMemo<Urgency>(
    () => URGENCY_OPTIONS[urgencyIndex]?.value ?? 'normal',
    [urgencyIndex]
  );

  function validate(): { ok: true; payload: ReturnType<typeof buildPayload> } | { ok: false } {
    const payload = buildPayload();

    // Range pre-check (Zod won't see number-vs-NaN coercion).
    if (Number.isNaN(payload.budget_min as number) || Number.isNaN(payload.budget_max as number)) {
      setErrors({
        ...(Number.isNaN(payload.budget_min as number)
          ? { budget_min: 'Budget minimum harus berupa angka' }
          : {}),
        ...(Number.isNaN(payload.budget_max as number)
          ? { budget_max: 'Budget maksimum harus berupa angka' }
          : {}),
      });
      return { ok: false };
    }

    const result = CreateJobInputSchema.safeParse(payload);
    if (result.success) {
      setErrors({});
      return { ok: true, payload };
    }

    const next: FormErrors = {};
    for (const issue of result.error.issues) {
      const top = issue.path[0];
      if (top === 'location') {
        next.location = 'Pilih lokasi pada peta';
      } else if (typeof top === 'string') {
        const key = top as keyof FormErrors;
        if (!next[key]) next[key] = issue.message;
      }
    }
    if (!location) next.location = 'Pilih lokasi pada peta';
    setErrors(next);
    return { ok: false };
  }

  function buildPayload() {
    const min = parseOptionalInt(budgetMin);
    const max = parseOptionalInt(budgetMax);
    return {
      title: title.trim(),
      description: description.trim(),
      category_id: categoryId,
      location: location ?? { lat: NaN, lng: NaN },
      address_text: addressText.trim() === '' ? undefined : addressText.trim(),
      budget_min: min,
      budget_max: max,
      urgency: selectedUrgency,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitError(null);

    const result = validate();
    if (!result.ok) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/jobs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(result.payload),
      });

      if (!res.ok) {
        const body = (await res.json().catch(() => ({}))) as {
          error?: string;
        };
        setSubmitError(body.error ?? 'Gagal memposting pekerjaan. Silakan coba lagi.');
        return;
      }

      const job = (await res.json()) as { id: string };
      router.push(jobPostingSuccessHref(job));
    } catch {
      setSubmitError('Tidak dapat terhubung ke server. Periksa koneksi Anda.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      <Card>
        <CardHeader>
          <CardTitle>Detail pekerjaan</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="space-y-1.5">
            <label htmlFor="title" className="text-sm font-medium text-foreground">
              Judul pekerjaan
            </label>
            <Input
              id="title"
              name="title"
              placeholder="Contoh: Servis AC tidak dingin"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={100}
              required
              aria-invalid={errors.title ? true : undefined}
              aria-describedby={errors.title ? 'title-error' : undefined}
            />
            {errors.title ? (
              <p id="title-error" className="text-xs text-destructive">
                {errors.title}
              </p>
            ) : null}
          </div>

          <div className="space-y-1.5">
            <label htmlFor="description" className="text-sm font-bold text-ink">
              Deskripsi
            </label>
            <Textarea
              id="description"
              name="description"
              rows={5}
              placeholder="Jelaskan kebutuhan Anda secara singkat dan jelas"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              required
              aria-invalid={errors.description ? true : undefined}
              aria-describedby={errors.description ? 'description-error' : undefined}
              className="resize-none"
            />
            <div className="flex items-center justify-between text-xs text-ink-soft">
              <span id="description-error" className="text-destructive font-bold">
                {errors.description ?? ''}
              </span>
              <span aria-hidden="true" className="font-medium">{description.length} / 1000</span>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="category_id" className="text-sm font-bold text-ink">
              Kategori
            </label>
            <select
              id="category_id"
              name="category_id"
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              required
              aria-invalid={errors.category_id ? true : undefined}
              aria-describedby={errors.category_id ? 'category-error' : undefined}
              className="flex h-12 w-full rounded-none border-2 border-ink bg-paper px-4 py-2 text-sm text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta disabled:cursor-not-allowed disabled:opacity-50 appearance-none bg-[url('data:image/svg+xml;charset=US-ASCII,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22292.4%22%20height%3D%22292.4%22%3E%3Cpath%20fill%3D%22%232A1B12%22%20d%3D%22M287%2069.4a17.6%2017.6%200%200%200-13-5.4H18.4c-5%200-9.3%201.8-12.9%205.4A17.6%2017.6%200%200%200%200%2082.2c0%205%201.8%209.3%205.4%2012.9l128%20127.9c3.6%203.6%207.8%205.4%2012.8%205.4s9.2-1.8%2012.8-5.4L287%2095c3.5-3.5%205.4-7.8%205.4-12.8%200-5-1.9-9.2-5.5-12.8z%22%2F%3E%3C%2Fsvg%3E')] bg-[length:0.65rem_auto] bg-[right_1rem_center] bg-no-repeat pr-10"
            >
              <option value="" disabled>
                Pilih kategori
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
            {errors.category_id ? (
              <p id="category-error" className="text-xs text-destructive font-bold">
                {errors.category_id}
              </p>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Lokasi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Klik pada peta untuk menentukan lokasi pekerjaan.
          </p>
          <LocationMapPicker
            value={location}
            onChange={(lat, lng) => setLocation({ lat, lng })}
          />
          {location ? (
            <p className="text-xs text-muted-foreground">
              Koordinat terpilih: {location.lat.toFixed(5)}, {location.lng.toFixed(5)}
            </p>
          ) : (
            <p className="text-xs text-muted-foreground">Belum ada lokasi yang dipilih.</p>
          )}
          {errors.location ? (
            <p className="text-xs text-destructive">{errors.location}</p>
          ) : null}

          <div className="space-y-1.5">
            <label htmlFor="address_text" className="text-sm font-medium text-foreground">
              Alamat (opsional)
            </label>
            <Input
              id="address_text"
              name="address_text"
              placeholder="Contoh: Jl. Sudirman No. 1, Jakarta"
              value={addressText}
              onChange={(e) => setAddressText(e.target.value)}
              maxLength={300}
            />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Budget &amp; urgensi</CardTitle>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="budget_min" className="text-sm font-medium text-foreground">
                Budget minimum
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="budget_min"
                  name="budget_min"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  placeholder="0"
                  value={budgetMin}
                  onChange={(e) => setBudgetMin(e.target.value)}
                  className="pl-9"
                  aria-invalid={errors.budget_min ? true : undefined}
                />
              </div>
              {errors.budget_min ? (
                <p className="text-xs text-destructive">{errors.budget_min}</p>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="budget_max" className="text-sm font-medium text-foreground">
                Budget maksimum
              </label>
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  Rp
                </span>
                <Input
                  id="budget_max"
                  name="budget_max"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={1000}
                  placeholder="0"
                  value={budgetMax}
                  onChange={(e) => setBudgetMax(e.target.value)}
                  className="pl-9"
                  aria-invalid={errors.budget_max ? true : undefined}
                />
              </div>
              {errors.budget_max ? (
                <p className="text-xs text-destructive">{errors.budget_max}</p>
              ) : null}
            </div>
          </div>

          <fieldset className="space-y-3">
            <legend className="text-sm font-bold text-ink">Kapan dibutuhkan?</legend>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {URGENCY_OPTIONS.map((option, idx) => {
                const active = urgencyIndex === idx;
                return (
                  <button
                    key={option.label}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setUrgencyIndex(idx)}
                    className={cn(
                      'border-2 border-ink px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-all shadow-thin hover:-translate-y-0.5 hover:shadow-mid rounded-none',
                      active
                        ? 'bg-terracotta text-cream'
                        : 'bg-paper text-ink hover:bg-paper-2'
                    )}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>
            <p className="text-xs font-medium text-ink-soft">
              * {URGENCY_OPTIONS[urgencyIndex]?.description}
            </p>
          </fieldset>
        </CardContent>
      </Card>

      {submitError ? (
        <div
          role="alert"
          className="border-2 border-ink bg-rose text-ink px-4 py-3 text-sm font-bold shadow-thin"
        >
          ⚠️ {submitError}
        </div>
      ) : null}

      <div className="flex items-center justify-end gap-3 pt-2">
        <Button type="submit" disabled={submitting}>
          {submitting ? 'Memposting…' : 'Posting Pekerjaan'}
        </Button>
      </div>
    </form>
  );
}

export default JobPostingForm;
