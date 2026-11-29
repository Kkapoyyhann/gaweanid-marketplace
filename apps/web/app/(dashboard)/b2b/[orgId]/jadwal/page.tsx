'use client';

import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'next/navigation';

const STATUS_STYLES: Record<string, string> = {
  scheduled:   'bg-indigo/20 text-indigo border-2 border-indigo',
  in_progress: 'bg-jade/20 text-jade border-2 border-jade',
  completed:   'bg-paper-2 text-ink-soft border-2 border-ink',
  cancelled:   'bg-destructive/20 text-destructive border-2 border-destructive',
};

interface Shift {
  id: string; title: string; worker_id: string; start_time: string; end_time: string;
  status: string; location_name: string | null;
}
interface Member {
  user_id: string; role: string;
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

const INPUT_CLS = 'mt-1 flex h-10 w-full border-2 border-ink bg-paper px-3 text-sm font-bold text-ink shadow-thin focus:outline-none focus:ring-2 focus:ring-terracotta';

export default function JadwalPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const [shifts, setShifts]     = useState<Shift[]>([]);
  const [members, setMembers]   = useState<Member[]>([]);
  const [loading, setLoading]   = useState(true);
  const [weekStart, setWeekStart] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    d.setHours(0, 0, 0, 0);
    return d;
  });
  const [showAdd, setShowAdd]     = useState(false);
  const [addForm, setAddForm]     = useState({ worker_id: '', title: '', start_time: '', end_time: '', location_name: '' });
  const [addError, setAddError]   = useState('');
  const [addLoading, setAddLoading] = useState(false);
  const [cancellingId, setCancellingId] = useState<string | null>(null);

  const weekDates = getWeekDates(weekStart);

  const load = useCallback(async () => {
    setLoading(true);
    const weekStr = weekStart.toISOString().split('T')[0];
    const res  = await fetch(`/api/shifts?org_id=${orgId}&week=${weekStr}`);
    const json = await res.json();
    setShifts(json.data ?? []);
    setLoading(false);
  }, [orgId, weekStart]);

  useEffect(() => { void load(); }, [load]);

  useEffect(() => {
    async function loadMembers() {
      const res  = await fetch(`/api/organizations/${orgId}/members`);
      const json = await res.json().catch(() => ({}));
      const rows = (json.data ?? []) as Member[];
      setMembers(rows);
      setAddForm((f) => ({ ...f, worker_id: f.worker_id || rows[0]?.user_id || '' }));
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
    try {
      const res  = await fetch('/api/shifts', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...addForm, org_id: orgId }),
      });
      const json = await res.json();
      if (!res.ok) { setAddError(json.error ?? 'Gagal membuat jadwal'); return; }
      setShowAdd(false);
      setAddForm({ worker_id: '', title: '', start_time: '', end_time: '', location_name: '' });
      void load();
    } catch { setAddError('Terjadi kesalahan. Silakan coba lagi.'); }
    finally   { setAddLoading(false); }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Batalkan jadwal ini?')) return;
    setCancellingId(id);
    try {
      const res = await fetch(`/api/shifts/${id}`, { method: 'DELETE' });
      if (!res.ok) {
        const json = await res.json().catch(() => ({})) as Record<string, unknown>;
        setAddError(typeof json.error === 'string' ? json.error : 'Gagal membatalkan jadwal');
        return;
      }
      void load();
    } finally { setCancellingId(null); }
  };

  const weekLabel = `${weekDates[0]!.toLocaleDateString('id-ID', { day: 'numeric', month: 'short' })} – ${weekDates[6]!.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })}`;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="border-4 border-ink bg-paper shadow-mid px-6 py-5 flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="font-serif text-2xl font-black text-ink">Jadwal Shift</h1>
          <p className="text-sm text-ink-soft">{weekLabel}</p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={prevWeek} className="border-2 border-ink bg-paper px-3 py-1.5 text-xs font-black uppercase tracking-widest text-ink shadow-thin hover:-translate-y-0.5 hover:shadow-mid transition-all">← Prev</button>
          <button onClick={thisWeek} className="border-2 border-ink bg-paper px-3 py-1.5 text-xs font-black uppercase tracking-widest text-ink shadow-thin hover:-translate-y-0.5 hover:shadow-mid transition-all">Minggu Ini</button>
          <button onClick={nextWeek} className="border-2 border-ink bg-paper px-3 py-1.5 text-xs font-black uppercase tracking-widest text-ink shadow-thin hover:-translate-y-0.5 hover:shadow-mid transition-all">Next →</button>
          <button
            onClick={() => setShowAdd(true)}
            className="border-2 border-ink bg-terracotta px-4 py-1.5 text-xs font-black uppercase tracking-widest text-cream shadow-mid hover:translate-x-[2px] hover:translate-y-[2px] hover:shadow-thin transition-all"
          >+ Tambah Jadwal</button>
        </div>
      </div>

      {/* Add Modal */}
      {showAdd && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-md border-4 border-ink bg-paper shadow-thick">
            <div className="border-b-4 border-ink bg-ink px-6 py-4">
              <h2 className="font-black uppercase tracking-widest text-paper">Tambah Jadwal Shift</h2>
            </div>
            <div className="p-6 space-y-4">
              {addError && <p className="border-2 border-destructive bg-destructive/10 px-3 py-2 text-sm font-bold text-destructive">{addError}</p>}
              <form onSubmit={handleAdd} className="space-y-4">
                <div>
                  <label htmlFor="shift-worker" className="text-xs font-black uppercase tracking-widest text-ink">Pekerja</label>
                  <select id="shift-worker" required value={addForm.worker_id}
                    onChange={(e) => setAddForm((f) => ({ ...f, worker_id: e.target.value }))}
                    className={INPUT_CLS}
                  >
                    {members.length === 0
                      ? <option value="">Belum ada anggota</option>
                      : members.map((m) => (
                        <option key={m.user_id} value={m.user_id}>
                          {m.profiles?.full_name ?? `#${m.user_id.slice(0, 8)}`} · {m.role}
                        </option>
                      ))}
                  </select>
                </div>
                {[
                  { id: 'shift-title', label: 'Judul Shift', key: 'title', placeholder: 'Contoh: Shift Pagi', type: 'text' },
                  { id: 'shift-start', label: 'Mulai', key: 'start_time', placeholder: '', type: 'datetime-local' },
                  { id: 'shift-end', label: 'Selesai', key: 'end_time', placeholder: '', type: 'datetime-local' },
                  { id: 'shift-loc', label: 'Lokasi (opsional)', key: 'location_name', placeholder: 'Nama lokasi', type: 'text' },
                ].map(({ id, label, key, placeholder, type }) => (
                  <div key={key}>
                    <label htmlFor={id} className="text-xs font-black uppercase tracking-widest text-ink">{label}</label>
                    <input id={id} type={type} placeholder={placeholder} required={key !== 'location_name'}
                      value={(addForm as Record<string, string>)[key]}
                      onChange={(e) => setAddForm((f) => ({ ...f, [key]: e.target.value }))}
                      className={INPUT_CLS} />
                  </div>
                ))}
                <div className="flex gap-3 pt-2">
                  <button type="button" onClick={() => setShowAdd(false)}
                    className="flex-1 border-2 border-ink bg-paper px-4 py-2 text-sm font-black uppercase tracking-widest text-ink shadow-thin hover:-translate-y-0.5 hover:shadow-mid transition-all">
                    Batal
                  </button>
                  <button type="submit" disabled={addLoading}
                    className="flex-1 border-2 border-ink bg-terracotta px-4 py-2 text-sm font-black uppercase tracking-widest text-cream shadow-mid disabled:opacity-50">
                    {addLoading ? 'Menyimpan...' : 'Simpan'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* Calendar grid */}
      {loading ? (
        <p className="py-12 text-center text-sm text-ink-soft">Memuat jadwal...</p>
      ) : (
        <div className="border-4 border-ink bg-paper shadow-mid overflow-hidden">
          {/* Day headers */}
          <div className="grid grid-cols-7 border-b-4 border-ink bg-ink">
            {DAYS.map((day, i) => {
              const isToday = weekDates[i]!.toDateString() === new Date().toDateString();
              return (
                <div key={day} className={`px-2 py-3 text-center border-r-2 border-ink/30 last:border-r-0 ${isToday ? 'bg-terracotta' : ''}`}>
                  <p className="text-[10px] font-black uppercase tracking-widest text-paper/70">{day}</p>
                  <p className="text-lg font-black text-paper">{weekDates[i]!.getDate()}</p>
                </div>
              );
            })}
          </div>
          {/* Day columns */}
          <div className="grid grid-cols-7 min-h-[200px]">
            {weekDates.map((date, i) => (
              <div key={i} className={`p-2 space-y-1.5 ${i !== 6 ? 'border-r-2 border-ink' : ''}`}>
                {shiftsForDay(date).map((shift) => (
                  <button
                    key={shift.id}
                    type="button"
                    disabled={!!cancellingId}
                    onClick={() => { if (!cancellingId && confirm(`Batalkan shift "${shift.title}"?`)) handleCancel(shift.id); }}
                    className={`w-full text-left border-2 p-1.5 text-xs transition-opacity ${cancellingId === shift.id ? 'opacity-40 cursor-wait' : 'cursor-pointer'} ${STATUS_STYLES[shift.status] ?? 'bg-paper border-ink text-ink'}`}
                  >
                    <p className="font-black truncate">{shift.title}</p>
                    <p className="opacity-70">
                      {new Date(shift.start_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}–
                      {new Date(shift.end_time).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })}
                    </p>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>
      )}
      <p className="text-xs text-ink-soft">💡 Klik pada shift untuk membatalkannya.</p>
    </div>
  );
}
