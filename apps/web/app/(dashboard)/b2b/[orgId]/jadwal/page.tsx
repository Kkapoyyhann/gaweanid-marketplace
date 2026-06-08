'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const STATUS_COLORS: Record<string, string> = {
  scheduled: 'bg-blue-100 text-blue-700 border-blue-200',
  in_progress: 'bg-green-100 text-green-700 border-green-200',
  completed: 'bg-gray-100 text-gray-600 border-gray-200',
  cancelled: 'bg-red-100 text-red-500 border-red-200',
};

interface Shift {
  id: string; title: string; worker_id: string; start_time: string; end_time: string;
  status: string; location_name: string | null;
}

interface Member {
  user_id: string;
  role: string;
  profiles?: { full_name: string | null };
}

const DAYS = ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'];

function getWeekDates(weekStart: Date) {
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(weekStart);
    d.setDate(weekStart.getDate() + i);
    return d;
  });
}

export default function JadwalPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [shifts, setShifts] = useState<Shift[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [loading, setLoading] = useState(true);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [showAdd, setShowAdd] = useState(false);
  const [addForm, setAddForm] = useState({ worker_id: '', title: '', start_time: '', end_time: '', location_name: '' });
  const [addError, setAddError] = useState('');
  const [addLoading, setAddLoading] = useState(false);

  const weekDates = getWeekDates(weekStart);

  const load = useCallback(async () => {
    setLoading(true);
    const weekStr = weekStart.toISOString().split('T')[0];
    const res = await fetch(`/api/shifts?org_id=${orgId}&week=${weekStr}`);
    const json = await res.json();
    setShifts(json.data ?? []);
    setLoading(false);
  }, [orgId, weekStart]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    async function loadMembers() {
      const res = await fetch(`/api/organizations/${orgId}/members`);
      const json = await res.json().catch(() => ({}));
      const rows = (json.data ?? []) as Member[];
      setMembers(rows);
      setAddForm((form) => ({
        ...form,
        worker_id: form.worker_id || rows[0]?.user_id || '',
      }));
    }
    void loadMembers();
  }, [orgId]);

  const prevWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate() - 7); setWeekStart(d); };
  const nextWeek = () => { const d = new Date(weekStart); d.setDate(d.getDate() + 7); setWeekStart(d); };
  const thisWeek = () => {
    const d = new Date(); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); d.setHours(0, 0, 0, 0); setWeekStart(d);
  };

  const shiftsForDay = (date: Date) =>
    shifts.filter((s) => new Date(s.start_time).toDateString() === date.toDateString());

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddLoading(true); setAddError('');
    const body = { ...addForm, org_id: orgId };
    const res = await fetch('/api/shifts', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
    const json = await res.json();
    if (!res.ok) { setAddError(json.message ?? 'Gagal membuat jadwal'); setAddLoading(false); return; }
    setShowAdd(false); setAddForm({ worker_id: '', title: '', start_time: '', end_time: '', location_name: '' }); void load();
    setAddLoading(false);
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Batalkan jadwal ini?')) return;
    await fetch(`/api/shifts/${id}`, { method: 'DELETE' });
    void load();
  };

  const weekLabel = `${weekDates[0]!.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} – ${weekDates[6]!.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Jadwal Shift</h1>
          <p className="text-sm text-muted-foreground">{weekLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={prevWeek} className="border-2 border-ink bg-paper px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink shadow-thin transition-all hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid">← Prev</button>
          <button onClick={thisWeek} className="border-2 border-ink bg-paper px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink shadow-thin transition-all hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid">Minggu Ini</button>
          <button onClick={nextWeek} className="border-2 border-ink bg-paper px-3 py-1.5 text-xs font-bold uppercase tracking-wider text-ink shadow-thin transition-all hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid">Next →</button>
          <button onClick={() => setShowAdd(true)} className="border-2 border-ink bg-terracotta px-4 py-1.5 text-xs font-bold uppercase tracking-wider text-cream shadow-mid transition-all hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-thin">
            + Tambah Jadwal
          </button>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
          <div className="bg-background rounded-xl border shadow-xl w-full max-w-md p-6 space-y-4">
            <h2 className="text-lg font-semibold">Tambah Jadwal Shift</h2>
            {addError && <p className="text-sm text-destructive bg-destructive/10 rounded p-2">{addError}</p>}
            <form onSubmit={handleAdd} className="space-y-3">
              <div>
                <label htmlFor="shift-worker" className="text-sm font-medium">Pekerja</label>
                <select
                  id="shift-worker"
                  required
                  value={addForm.worker_id}
                  onChange={(e) => setAddForm((f) => ({ ...f, worker_id: e.target.value }))}
                  className="mt-1 flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta"
                >
                  {members.length === 0 ? (
                    <option value="">Belum ada anggota</option>
                  ) : (
                    members.map((member) => (
                      <option key={member.user_id} value={member.user_id}>
                        {member.profiles?.full_name ?? `Pengguna #${member.user_id.slice(0, 8)}`} · {member.role}
                      </option>
                    ))
                  )}
                </select>
              </div>
              {[
                { id: 'shift-title', label: 'Judul Shift', key: 'title', placeholder: 'Contoh: Shift Pagi', type: 'text' },
                { id: 'shift-start', label: 'Mulai', key: 'start_time', placeholder: '', type: 'datetime-local' },
                { id: 'shift-end', label: 'Selesai', key: 'end_time', placeholder: '', type: 'datetime-local' },
                { id: 'shift-loc', label: 'Lokasi (opsional)', key: 'location_name', placeholder: 'Nama lokasi', type: 'text' },
              ].map(({ id, label, key, placeholder, type }) => (
                <div key={key}>
                  <label htmlFor={id} className="text-sm font-medium">{label}</label>
                  <input id={id} type={type} placeholder={placeholder} required={key !== 'location_name'}
                    value={(addForm as Record<string, string>)[key]}
                    onChange={(e) => setAddForm((f) => ({ ...f, [key]: e.target.value }))}
                    className="mt-1 flex h-10 w-full rounded-none border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-terracotta" />
                </div>
              ))}
              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowAdd(false)} className="flex-1 border-2 border-ink bg-paper px-4 py-2 text-sm font-bold text-ink shadow-thin transition-all hover:-translate-y-0.5 hover:bg-paper-2 hover:shadow-mid">Batal</button>
                <button type="submit" disabled={addLoading} className="flex-1 border-2 border-ink bg-terracotta px-4 py-2 text-sm font-bold text-cream shadow-mid disabled:opacity-50">
                  {addLoading ? 'Menyimpan...' : 'Simpan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Calendar Grid */}
      {loading ? (
        <div className="py-12 text-center text-sm text-muted-foreground">Memuat jadwal...</div>
      ) : (
        <div className="grid grid-cols-7 gap-2">
          {DAYS.map((day, i) => (
            <div key={day} className="space-y-2">
              <div className="text-center">
                <p className="text-xs font-medium text-muted-foreground">{day}</p>
                <p className={`text-sm font-bold ${weekDates[i]!.toDateString() === new Date().toDateString() ? 'text-primary' : ''}`}>
                  {weekDates[i]!.getDate()}
                </p>
              </div>
              <div className="space-y-1.5 min-h-[120px]">
                {shiftsForDay(weekDates[i]!).map((shift) => (
                  <div
                    key={shift.id}
                    className={`rounded-md border p-1.5 text-xs cursor-pointer ${STATUS_COLORS[shift.status] ?? 'bg-gray-100'}`}
                    onClick={() => { if (confirm(`Batalkan shift "${shift.title}"?`)) handleCancel(shift.id); }}
                  >
                    <p className="font-medium truncate">{shift.title}</p>
                    <p className="opacity-80">
                      {new Date(shift.start_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}–
                      {new Date(shift.end_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
      <p className="text-xs text-muted-foreground">💡 Klik pada shift untuk membatalkannya.</p>
    </div>
  );
}
