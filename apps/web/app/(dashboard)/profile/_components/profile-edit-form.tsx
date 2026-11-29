'use client';

import { useMemo, useState } from 'react';
import type { ChangeEvent, FormEvent } from 'react';

import dynamic from 'next/dynamic';
import {
  Button,
  Input,
} from '@gaweanid/ui';
import {
  ProfileUpdateSchema,
  WorkerOnboardingSchema,
  WorkerUpdateSchema,
  type ProfileUpdate,
  type WorkerUpdate,
} from '@gaweanid/types';
import type { Category, Profile, WorkerProfile } from '@gaweanid/db';

interface ProfileEditFormProps {
  profile: Profile;
  workerProfile: WorkerProfile | null;
  workerCategoryIds: string[];
  workerLocation: { lat: number; lng: number } | null;
  categories: Pick<Category, 'id' | 'name' | 'slug'>[];
}

type ProfileFieldErrors = Partial<Record<keyof ProfileUpdate, string>>;
type WorkerFieldErrors = Partial<Record<keyof WorkerUpdate, string>>;
type FieldErrors = ProfileFieldErrors & WorkerFieldErrors;

interface AvatarUploadResponse {
  avatar_url: string;
}

interface ApiErrorBody {
  error?: string;
  issues?: Record<string, string[] | undefined>;
}

const LocationMapPicker = dynamic(
  () => import('../../jobs/_components/location-map-picker'),
  { ssr: false }
);

const SUCCESS_MESSAGE = 'Profil berhasil diperbarui';

async function readJson<T>(res: Response): Promise<T | null> {
  try {
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function ProfileEditForm({
  profile,
  workerProfile,
  workerCategoryIds,
  workerLocation,
  categories,
}: ProfileEditFormProps) {
  const isWorker = profile.role === 'WORKER';

  const [fullName, setFullName] = useState<string>(profile.full_name ?? '');
  const [phone, setPhone] = useState<string>(profile.phone ?? '');
  const [address, setAddress] = useState<string>(profile.address ?? '');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(profile.avatar_url);
  const [avatarFile, setAvatarFile] = useState<File | null>(null);

  const [bio, setBio] = useState<string>(workerProfile?.bio ?? '');
  const [hourlyRate, setHourlyRate] = useState<string>(
    workerProfile?.hourly_rate != null ? String(workerProfile.hourly_rate) : '',
  );
  const [serviceRadiusKm, setServiceRadiusKm] = useState<number>(
    workerProfile?.service_radius_km ?? 5,
  );
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>(
    workerCategoryIds,
  );
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(
    workerLocation,
  );

  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState<boolean>(false);
  const [saving, setSaving] = useState<boolean>(false);

  const avatarPreview = useMemo(() => {
    if (avatarFile) return URL.createObjectURL(avatarFile);
    return avatarUrl ?? null;
  }, [avatarFile, avatarUrl]);

  function handleAvatarChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    setAvatarFile(file);
  }

  function toggleCategory(categoryId: string) {
    setSelectedCategoryIds((current) =>
      current.includes(categoryId)
        ? current.filter((id) => id !== categoryId)
        : [...current, categoryId],
    );
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true);
    setSuccess(false);
    setFormError(null);
    setErrors({});

    try {
      let nextAvatarUrl: string | null = avatarUrl;

      // 1) Upload avatar (if a file was chosen).
      if (avatarFile) {
        const formData = new FormData();
        formData.append('file', avatarFile);
        const uploadRes = await fetch('/api/upload/avatar', {
          method: 'POST',
          body: formData,
        });
        if (!uploadRes.ok) {
          const body = await readJson<ApiErrorBody>(uploadRes);
          throw new Error(body?.error ?? 'Gagal mengunggah foto');
        }
        const uploadBody = await readJson<AvatarUploadResponse>(uploadRes);
        if (!uploadBody?.avatar_url) {
          throw new Error('Gagal mengunggah foto');
        }
        nextAvatarUrl = uploadBody.avatar_url;
      }

      // 2) Validate + send profile fields.
      const profilePayload: ProfileUpdate = {
        full_name: fullName.trim() || undefined,
        phone: phone.trim() ? phone.trim() : undefined,
        address: address.trim() ? address.trim() : undefined,
        ...(nextAvatarUrl ? { avatar_url: nextAvatarUrl } : {}),
      };

      const profileParsed = ProfileUpdateSchema.safeParse(profilePayload);
      if (!profileParsed.success) {
        const fieldErrors = profileParsed.error.flatten().fieldErrors;
        const next: ProfileFieldErrors = {};
        (Object.keys(fieldErrors) as (keyof ProfileUpdate)[]).forEach((key) => {
          const message = fieldErrors[key]?.[0];
          if (message) next[key] = message;
        });
        setErrors(next);
        return;
      }

      const profileRes = await fetch('/api/profiles/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(profileParsed.data),
      });
      if (!profileRes.ok) {
        const body = await readJson<ApiErrorBody>(profileRes);
        if (body?.issues) {
          const apiErrors: ProfileFieldErrors = {};
          (Object.keys(body.issues) as (keyof ProfileUpdate)[]).forEach((key) => {
            const message = body.issues?.[key]?.[0];
            if (message) apiErrors[key] = message;
          });
          setErrors(apiErrors);
        }
        throw new Error(body?.error ?? 'Gagal menyimpan profil');
      }

      // 3) Worker-only fields.
      if (isWorker) {
        const parsedRate = hourlyRate.trim() === '' ? undefined : Number(hourlyRate);
        const workerPayload: WorkerUpdate = {
          bio: bio.trim() ? bio.trim() : undefined,
          service_radius_km: serviceRadiusKm,
          ...(parsedRate != null && Number.isFinite(parsedRate)
            ? { hourly_rate: Math.trunc(parsedRate) }
            : {}),
          ...(selectedCategoryIds.length > 0
            ? { category_ids: selectedCategoryIds }
            : {}),
          ...(location ? { location } : {}),
        };

        const workerParsed = workerProfile
          ? WorkerUpdateSchema.safeParse(workerPayload)
          : WorkerOnboardingSchema.safeParse({
              ...workerPayload,
              category_ids: selectedCategoryIds,
              location,
            });
        if (!workerParsed.success) {
          const fieldErrors = workerParsed.error.flatten().fieldErrors;
          const next: WorkerFieldErrors = {};
          (Object.keys(fieldErrors) as (keyof WorkerUpdate)[]).forEach((key) => {
            const message = fieldErrors[key]?.[0];
            if (message) next[key] = message;
          });
          setErrors((prev) => ({ ...prev, ...next }));
          return;
        }

        const workerRes = await fetch(workerProfile ? '/api/workers/me' : '/api/workers/onboard', {
          method: workerProfile ? 'PUT' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(workerParsed.data),
        });
        if (!workerRes.ok) {
          const body = await readJson<ApiErrorBody>(workerRes);
          if (body?.issues) {
            const apiErrors: WorkerFieldErrors = {};
            (Object.keys(body.issues) as (keyof WorkerUpdate)[]).forEach((key) => {
              const message = body.issues?.[key]?.[0];
              if (message) apiErrors[key] = message;
            });
            setErrors((prev) => ({ ...prev, ...apiErrors }));
          }
          throw new Error(body?.error ?? 'Gagal menyimpan profil pekerja');
        }
      }

      // Persist optimistic UI state so a refresh-free save still shows the
      // new avatar.
      if (nextAvatarUrl !== avatarUrl) {
        setAvatarUrl(nextAvatarUrl);
      }
      setAvatarFile(null);
      setSuccess(true);
      if (isWorker && !workerProfile) {
        window.location.reload();
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Gagal menyimpan profil';
      setFormError(message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6" noValidate>
      {success ? (
        <div
          role="status"
          data-testid="profile-success-banner"
          className="rounded-lg border-2 border-jade bg-jade/10 px-4 py-3 text-sm font-medium text-jade shadow-thin"
        >
          {SUCCESS_MESSAGE}
        </div>
      ) : null}

      {formError ? (
        <div
          role="alert"
          data-testid="profile-error-banner"
          className="rounded-md border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
        >
          {formError}
        </div>
      ) : null}

      <section className="space-y-4">
        <div className="flex items-center gap-4">
          {avatarPreview ? (
            // Plain <img> keeps preview simple (object URLs / Supabase URLs).
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={avatarPreview}
              alt={`Foto avatar ${fullName || profile.full_name}`}
              className="h-20 w-20 border-2 border-ink object-cover shadow-thin"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center border-2 border-ink bg-paper-2 text-sm font-black text-ink shadow-thin">
              {fullName.slice(0, 2).toUpperCase() || 'GA'}
            </div>
          )}
          <label className="space-y-1 text-sm">
            <span className="font-medium text-foreground">Foto profil</span>
            <input
              type="file"
              name="avatar"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleAvatarChange}
              data-testid="avatar-input"
              className="block text-sm font-medium text-ink-soft file:mr-3 file:rounded-none file:border-2 file:border-ink file:bg-terracotta file:px-4 file:py-2 file:text-sm file:font-bold file:text-cream file:shadow-thin hover:file:bg-saffron hover:file:text-ink"
            />
            <span className="text-xs text-muted-foreground">
              Maksimal 2MB (JPG, PNG, atau WEBP).
            </span>
          </label>
        </div>

        <Field
          label="Nama lengkap"
          htmlFor="full_name"
          error={errors.full_name}
        >
          <Input
            id="full_name"
            name="full_name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            autoComplete="name"
            required
          />
        </Field>

        <Field label="Nomor telepon" htmlFor="phone" error={errors.phone}>
          <Input
            id="phone"
            name="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="08xxxxxxxxxx"
            inputMode="tel"
            autoComplete="tel"
          />
        </Field>

        <Field label="Alamat" htmlFor="address" error={errors.address}>
          <textarea
            id="address"
            name="address"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            rows={3}
            className="flex min-h-[100px] w-full rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta disabled:cursor-not-allowed disabled:opacity-50"
          />
        </Field>
      </section>

      {isWorker ? (
        <section className="space-y-4 border-t border-border pt-6">
          <div>
            <h2 className="text-base font-semibold text-foreground">Profil Pekerja</h2>
            <p className="text-sm text-muted-foreground">
              Informasi yang dilihat klien saat mencari pekerja.
            </p>
          </div>

          <Field label="Bio" htmlFor="bio" error={errors.bio}>
            <textarea
              id="bio"
              name="bio"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              rows={4}
              placeholder="Ceritakan pengalaman dan keahlian Anda."
              className="flex min-h-[120px] w-full rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            />
          </Field>

          {categories.length > 0 ? (
            <Field label="Kategori layanan" error={errors.category_ids}>
              <div
                className="grid gap-2 sm:grid-cols-2"
                data-testid="category-checkboxes"
              >
                {categories.map((category) => {
                  const checked = selectedCategoryIds.includes(category.id);
                  return (
                    <label
                      key={category.id}
                      className={`flex cursor-pointer items-center gap-2 border-2 border-ink px-3 py-2 text-sm font-bold shadow-thin transition-all ${checked ? 'bg-terracotta text-cream shadow-mid' : 'bg-paper text-ink hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid'}`}
                    >
                      <input
                        type="checkbox"
                        name="category_ids"
                        value={category.id}
                        checked={checked}
                        onChange={() => toggleCategory(category.id)}
                        className="h-4 w-4 rounded-none border-2 border-ink accent-terracotta"
                      />
                      <span>{category.name}</span>
                    </label>
                  );
                })}
              </div>
            </Field>
          ) : null}

          <Field
            label="Tarif per jam (Rp)"
            htmlFor="hourly_rate"
            error={errors.hourly_rate}
          >
            <Input
              id="hourly_rate"
              name="hourly_rate"
              type="number"
              min={0}
              step={1000}
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
              placeholder="50000"
              inputMode="numeric"
            />
          </Field>

          <Field label="Lokasi layanan" error={errors.location}>
            <LocationMapPicker
              value={location ?? undefined}
              radius={serviceRadiusKm}
              onChange={(lat, lng, address_text) => {
                setLocation({ lat, lng });
                if (address_text) {
                  setAddress(address_text);
                }
              }}
            />
          </Field>

          <Field
            label={`Radius layanan: ${serviceRadiusKm} km`}
            htmlFor="service_radius_km"
            error={errors.service_radius_km}
          >
            <input
              id="service_radius_km"
              name="service_radius_km"
              type="range"
              min={1}
              max={100}
              step={1}
              value={serviceRadiusKm}
              onChange={(e) => setServiceRadiusKm(Number(e.target.value))}
              className="w-full accent-primary"
            />
          </Field>
        </section>
      ) : null}

      <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
        <Button type="submit" disabled={saving} data-testid="profile-save-button">
          {saving ? 'Menyimpan…' : 'Simpan Perubahan'}
        </Button>
      </div>
    </form>
  );
}

function Field({
  label,
  htmlFor,
  error,
  children,
}: {
  label: string;
  htmlFor?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <label
        htmlFor={htmlFor}
        className="text-sm font-medium text-foreground"
      >
        {label}
      </label>
      {children}
      {error ? (
        <p className="text-xs text-destructive" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
