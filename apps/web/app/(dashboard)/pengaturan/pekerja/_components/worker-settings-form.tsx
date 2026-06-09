'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';

import { Badge, Button, Input } from '@gaweanid/ui';
import type { Category } from '@gaweanid/db';

import { showToast, Toaster } from '../../../pekerjaan/[id]/_components/toast';

interface Initial {
  bio: string;
  skills: string[];
  service_radius_km: number;
  hourly_rate: number | null;
  category_ids: string[];
  location?: { lat: number; lng: number } | null;
  address_text?: string | null;
}

const LocationMapPicker = dynamic(
  () => import('../../../jobs/_components/location-map-picker'),
  { ssr: false }
);

export function WorkerSettingsForm({
  initial,
  categories,
}: {
  initial: Initial;
  categories: Pick<Category, 'id' | 'name' | 'slug'>[];
}) {
  const router = useRouter();
  const [bio, setBio] = useState(initial.bio);
  const [skills, setSkills] = useState<string[]>(initial.skills);
  const [skillDraft, setSkillDraft] = useState('');
  const [radius, setRadius] = useState(initial.service_radius_km);
  const [hourlyRate, setHourlyRate] = useState<string>(
    initial.hourly_rate != null ? String(initial.hourly_rate) : '',
  );
  const [categoryIds, setCategoryIds] = useState<Set<string>>(
    new Set(initial.category_ids),
  );
  const [location, setLocation] = useState<{ lat: number; lng: number } | undefined>(
    initial.location ?? undefined
  );
  const [addressText, setAddressText] = useState<string | undefined>(
    initial.address_text ?? undefined
  );
  const [saving, setSaving] = useState(false);

  const sortedCategories = useMemo(
    () => [...categories].sort((a, b) => a.name.localeCompare(b.name, 'id')),
    [categories],
  );

  function toggleCategory(id: string) {
    setCategoryIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function addSkill() {
    const v = skillDraft.trim();
    if (!v || skills.includes(v)) return;
    setSkills((s) => [...s, v]);
    setSkillDraft('');
  }

  function removeSkill(s: string) {
    setSkills((arr) => arr.filter((x) => x !== s));
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (categoryIds.size === 0) {
      showToast('Pilih minimal satu kategori', 'error');
      return;
    }
    if (radius < 1 || radius > 100) {
      showToast('Radius harus antara 1 dan 100 km', 'error');
      return;
    }

    const rateNum = hourlyRate.trim() === '' ? null : Number(hourlyRate);
    if (rateNum !== null && (Number.isNaN(rateNum) || rateNum < 0)) {
      showToast('Tarif per jam tidak valid', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch('/api/workers/me', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bio: bio.trim() || undefined,
          skills,
          service_radius_km: radius,
          hourly_rate: rateNum,
          category_ids: Array.from(categoryIds),
          location: location ? { lat: location.lat, lng: location.lng } : undefined,
          address_text: addressText || undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(data.error ?? 'Gagal menyimpan');
      showToast('Profil pekerja berhasil diperbarui');
      router.refresh();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Gagal menyimpan', 'error');
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <Toaster />
      <form className="space-y-6" onSubmit={onSubmit}>
        {/* Bio */}
        <div className="space-y-1.5">
          <label htmlFor="bio" className="text-sm font-medium">
            Bio singkat
          </label>
          <textarea
            id="bio"
            rows={4}
            maxLength={1000}
            placeholder="Ceritakan pengalaman dan keahlian Anda..."
            className="flex min-h-[120px] w-full rounded-none border-2 border-ink bg-paper px-4 py-3 text-sm text-ink placeholder:text-ink-soft/40 shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">{bio.length}/1000</p>
        </div>

        {/* Categories */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Kategori layanan</label>
          <p className="text-xs text-muted-foreground">
            Pilih satu atau lebih kategori. Klien akan mencocokkan berdasarkan kategori ini.
          </p>
          <div className="flex flex-wrap gap-2">
            {sortedCategories.map((c) => {
              const active = categoryIds.has(c.id);
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => toggleCategory(c.id)}
                  className={
                    'border-2 border-ink px-3 py-1 text-xs font-bold uppercase tracking-wider transition-all shadow-thin ' +
                    (active
                      ? 'bg-terracotta text-cream shadow-mid'
                      : 'bg-paper text-ink hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid')
                  }
                  data-testid="category-pill"
                >
                  {c.name}
                </button>
              );
            })}
          </div>
        </div>

        {/* Skills */}
        <div className="space-y-2">
          <label htmlFor="skill" className="text-sm font-medium">
            Keahlian
          </label>
          <div className="flex gap-2">
            <Input
              id="skill"
              placeholder="cth: AC inverter, ducting"
              value={skillDraft}
              onChange={(e) => setSkillDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSkill();
                }
              }}
            />
            <Button type="button" variant="outline" onClick={addSkill}>
              Tambah
            </Button>
          </div>
          {skills.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {skills.map((s) => (
                <Badge
                  key={s}
                  variant="secondary"
                  className="cursor-pointer"
                  onClick={() => removeSkill(s)}
                  title="Klik untuk hapus"
                >
                  {s} ×
                </Badge>
              ))}
            </div>
          )}
        </div>

        {/* Radius + hourly rate */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <label htmlFor="radius" className="text-sm font-medium">
              Radius layanan (km)
            </label>
            <Input
              id="radius"
              type="number"
              min={1}
              max={100}
              value={radius}
              onChange={(e) => setRadius(Number(e.target.value))}
            />
          </div>
          <div className="space-y-1.5">
            <label htmlFor="rate" className="text-sm font-medium">
              Tarif per jam (Rp)
            </label>
            <Input
              id="rate"
              type="number"
              min={0}
              placeholder="cth: 75000"
              value={hourlyRate}
              onChange={(e) => setHourlyRate(e.target.value)}
            />
          </div>
        </div>

        {/* Location Map */}
        <div className="space-y-2">
          <label className="text-sm font-medium">Lokasi & Area Layanan</label>
          <p className="text-xs text-muted-foreground">
            Tentukan titik pusat dan sesuaikan radius layanan Anda.
          </p>
          <LocationMapPicker
            value={location}
            radius={radius}
            onChange={(lat, lng, address) => {
              setLocation({ lat, lng });
              if (address) setAddressText(address);
            }}
          />
          {addressText ? (
            <p className="text-sm text-muted-foreground mt-2">
              <span className="font-semibold text-foreground">Alamat:</span> {addressText}
            </p>
          ) : null}
        </div>

        <div className="flex justify-end">
          <Button type="submit" disabled={saving} data-testid="btn-simpan-pekerja">
            {saving ? 'Menyimpan...' : 'Simpan perubahan'}
          </Button>
        </div>
      </form>
    </>
  );
}
