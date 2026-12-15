'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { KeyRound, MessageCircle, Send, Trash2, X } from 'lucide-react';
import { useHse } from '@/lib/store/hse-store';
import type { HseDatabase } from '@/types/hse';

const KEY_STORAGE = 'k3_gemini_key';
const MODELS = ['gemini-3.5-flash', 'gemini-2.5-flash'] as const;

interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

const QUICK_QUESTIONS = [
  'APAR apa yang mau kedaluwarsa?',
  'Ringkas temuan kritis saya',
  'Syarat kerja di ketinggian?',
  'Izin kerja apa yang masih aktif?',
];

function summarizeDb(db: HseDatabase): string {
  const today = new Date();
  const in30 = new Date(today.getTime() + 30 * 86400000);
  const lines: string[] = [];

  const open = db.findings.filter((f) => f.status !== 'Close');
  const critical = open.filter((f) => f.cat === 'Tinggi' || f.cat === 'Ekstrim');
  lines.push(
    `Temuan: total ${db.findings.length}, belum close ${open.length}, risiko tinggi/ekstrim belum close ${critical.length}.`
  );
  critical.slice(0, 5).forEach((f) => {
    lines.push(`- Temuan ${f.cat} di ${f.location}: ${f.desc} (status ${f.status}, tenggat ${f.deadline || '-'})`);
  });

  const aparExp = db.apar.filter((a) => a.exp && new Date(a.exp) < today);
  const aparSoon = db.apar.filter(
    (a) => a.exp && new Date(a.exp) >= today && new Date(a.exp) <= in30
  );
  lines.push(
    `APAR: total ${db.apar.length} unit, kedaluwarsa ${aparExp.length}, kedaluwarsa ≤30 hari ${aparSoon.length}.`
  );
  [...aparExp, ...aparSoon].slice(0, 6).forEach((a) => {
    lines.push(`- APAR ${a.kode} di ${a.lokasi} (${a.jenis} ${a.ukuran}) exp ${a.exp}, kondisi ${a.kondisi}`);
  });

  const permits = db.permits.filter((p) => p.status === 'Aktif');
  lines.push(`Izin kerja aktif: ${permits.length}.`);
  permits.slice(0, 5).forEach((p) => {
    lines.push(`- Izin ${p.no} ${p.jenis} di ${p.lokasi}, berlaku s.d. ${p.expiry}`);
  });

  const incidents = [...db.incidents].sort((a, b) => (a.date < b.date ? 1 : -1));
  lines.push(`Insiden tercatat: ${db.incidents.length}.`);
  incidents.slice(0, 3).forEach((i) => {
    lines.push(`- Insiden ${i.date} ${i.jenis} di ${i.loc}: ${i.desc}`);
  });

  const due = db.compliance.filter(
    (c) => c.status !== 'Selesai' && c.due && new Date(c.due) <= in30
  );
  const audits = db.audits.filter((a) => a.status === 'Terjadwal');
  lines.push(
    `Kepatuhan jatuh tempo ≤30 hari: ${due.length}. Audit terjadwal: ${audits.length}.`
  );
  due.slice(0, 5).forEach((c) => {
    lines.push(`- Kepatuhan ${c.nama} (${c.objek}) jatuh tempo ${c.due}`);
  });

  return lines.join('\n');
}

function systemPrompt(summary: string): string {
  return [
    'Kamu adalah Ino, asisten K3 di dalam aplikasi K3Tools untuk petugas HSE Indonesia.',
    'Jawab dalam Bahasa Indonesia santai tapi profesional, singkat dan padat (maksimal beberapa paragraf pendek atau daftar ringkas).',
    'Sebut dasar regulasi bila relevan (Permenaker, PP, UU) dengan nomor yang tepat. Bila tidak yakin, akui dan sarankan verifikasi ke teks regulasi resmi.',
    'Kamu bukan pengganti penilaian Ahli K3; untuk keputusan kritis sarankan verifikasi lapangan.',
    'Berikut ringkasan data K3 pengguna saat ini (agregat dari modul K3Tools). Gunakan untuk menjawab pertanyaan tentang datanya; bila data tidak memuat jawabannya, katakan terus terang:',
    summary || '(data modul kosong/belum tersedia)',
  ].join('\n');
}

async function askGemini(
  key: string,
  summary: string,
  history: ChatMessage[]
): Promise<string> {
  let lastError = '';
  for (const model of MODELS) {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt(summary) }] },
          contents: history.map((m) => ({
            role: m.role,
            parts: [{ text: m.text }],
          })),
        }),
      }
    );
    if (res.ok) {
      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim() ?? '';
      if (text) return text;
      lastError = 'Model tidak memberi jawaban. Coba tanya lagi ya.';
      continue;
    }
    if (res.status === 400 || res.status === 403) {
      throw new Error('API key sepertinya salah atau tidak aktif. Periksa lagi key-nya ya.');
    }
    if (res.status === 429) {
      lastError = 'Kuota gratis Gemini sedang habis. Tunggu sebentar lalu coba lagi.';
      continue;
    }
    if (res.status === 404) {
      lastError = 'Model tidak tersedia, mencoba model cadangan…';
      continue;
    }
    lastError = `Gemini menjawab error ${res.status}. Coba lagi sebentar lagi.`;
  }
  throw new Error(lastError || 'Tidak bisa menghubungi Gemini.');
}

export function AiChatPanel() {
  const { db, user, authReady } = useHse();
  const [open, setOpen] = useState(false);
  const [apiKey, setApiKey] = useState(() => {
    try {
      return typeof window === 'undefined'
        ? ''
        : (localStorage.getItem(KEY_STORAGE) ?? '');
    } catch {
      return '';
    }
  });
  const [keyDraft, setKeyDraft] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);


  const summary = useMemo(() => {
    try {
      return summarizeDb(db);
    } catch {
      return '';
    }
  }, [db]);

  const hasData =
    db.findings.length + db.apar.length + db.permits.length + db.incidents.length > 0;

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, busy, open]);

  const saveKey = useCallback(() => {
    const k = keyDraft.trim();
    if (!k) return;
    try {
      localStorage.setItem(KEY_STORAGE, k);
    } catch {
      /* abaikan */
    }
    setApiKey(k);
    setKeyDraft('');
    setError('');
  }, [keyDraft]);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || busy) return;
      if (!apiKey) {
        setError('Isi dulu API key Gemini di atas ya.');
        return;
      }
      const next: ChatMessage[] = [...messages, { role: 'user', text }];
      setMessages(next);
      setInput('');
      setBusy(true);
      setError('');
      try {
        const reply = await askGemini(apiKey, summary, next);
        setMessages([...next, { role: 'model', text: reply }]);
      } catch (e) {
        const msg =
          e instanceof TypeError
            ? 'Sepertinya sedang offline. Periksa koneksi lalu coba lagi.'
            : e instanceof Error
              ? e.message
              : 'Ada gangguan. Coba lagi ya.';
        setError(msg);
      } finally {
        setBusy(false);
      }
    },
    [apiKey, busy, messages, summary]
  );

  if (!authReady || !user) return null;

  return (
    <>
      <button
        type="button"
        aria-label={open ? 'Tutup Asisten K3' : 'Buka Asisten K3'}
        onClick={() => setOpen((v) => !v)}
        className="no-print fixed right-4 bottom-[max(5.5rem,calc(env(safe-area-inset-bottom,0px)+5rem))] z-40 flex h-13 w-13 items-center justify-center rounded-full border border-[var(--border-default)] bg-[var(--bg-surface)] text-[var(--text-primary)] shadow-[var(--shadow-elevated)] transition-transform duration-150 hover:scale-105 active:scale-95 md:right-6 md:bottom-6"
        style={{ height: 52, width: 52 }}
      >
        {open ? <X size={22} /> : <MessageCircle size={22} />}
      </button>

      {open && (
        <section
          aria-label="Panel Asisten K3"
          className="no-print fixed inset-x-3 bottom-[max(9.5rem,calc(env(safe-area-inset-bottom,0px)+9rem))] z-40 flex max-h-[68dvh] flex-col overflow-hidden rounded-3xl border border-[var(--border-default)] bg-[var(--bg-surface)] shadow-[var(--shadow-elevated)] sm:inset-x-auto sm:right-4 sm:w-[400px] md:right-6 md:bottom-24 md:max-h-[74dvh]"
        >
          <header className="border-b border-[var(--border-default)] px-5 py-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  className="text-lg font-bold tracking-[-0.02em] text-[var(--text-primary)]"
                  style={{ fontFamily: 'var(--font-bricolage), sans-serif' }}
                >
                  Asisten K3
                </h2>
                <p className="mt-0.5 text-xs text-[var(--text-secondary)]">
                  AI di dalam K3Tools — bukan pengganti penilaian Ahli K3
                </p>
              </div>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label="Hapus riwayat chat"
                  onClick={() => {
                    setMessages([]);
                    setError('');
                  }}
                  className="rounded-full p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] active:scale-95"
                >
                  <Trash2 size={16} />
                </button>
                <button
                  type="button"
                  aria-label="Tutup panel"
                  onClick={() => setOpen(false)}
                  className="rounded-full p-2 text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-elevated)] active:scale-95"
                >
                  <X size={16} />
                </button>
              </div>
            </div>
            <p className="mt-2 font-mono text-[11px] tracking-wide text-[var(--text-muted)] uppercase">
              {hasData
                ? 'Data modul terhubung: temuan · APAR · izin · insiden'
                : 'Data modul masih kosong — jawab umum K3 saja'}
            </p>
          </header>

          {!apiKey && (
            <div className="border-b border-[var(--border-default)] px-5 py-4">
              <label
                htmlFor="k3-gemini-key"
                className="flex items-center gap-2 text-sm font-semibold text-[var(--text-primary)]"
              >
                <KeyRound size={15} /> API key Gemini
              </label>
              <p className="mt-1 text-xs leading-relaxed text-[var(--text-secondary)]">
                Isi sekali saja. Key disimpan di browser ini (localStorage) dan hanya
                dikirim ke generativelanguage.googleapis.com — tidak ke server lain.
              </p>
              <div className="mt-3 flex gap-2">
                <input
                  id="k3-gemini-key"
                  type="password"
                  autoComplete="off"
                  placeholder="Tempel API key di sini"
                  value={keyDraft}
                  onChange={(e) => setKeyDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && saveKey()}
                  className="min-w-0 flex-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-2 text-base text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
                />
                <button
                  type="button"
                  onClick={saveKey}
                  className="shrink-0 rounded-full bg-[var(--accent)] px-4 py-2 text-sm font-bold text-white transition-transform active:scale-95"
                >
                  Simpan
                </button>
              </div>
            </div>
          )}

          <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4">
            {messages.length === 0 && (
              <div>
                <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                  Halo, aku Ino — asisten K3 di aplikasi ini. Tanya soal regulasi,
                  HIRADC/JSA, atau data modulmu. Contoh:
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {QUICK_QUESTIONS.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => send(q)}
                      className="rounded-full border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] transition-transform active:scale-95"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            )}
            <div className="flex flex-col gap-2.5">
              {messages.map((m, i) => (
                <div
                  key={i}
                  className={
                    m.role === 'user'
                      ? 'max-w-[85%] self-end rounded-2xl rounded-br-md bg-[var(--accent)] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-white'
                      : 'max-w-[88%] self-start rounded-2xl rounded-bl-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-[var(--text-primary)]'
                  }
                >
                  {m.text}
                </div>
              ))}
              {busy && (
                <div
                  aria-live="polite"
                  className="self-start rounded-2xl rounded-bl-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm text-[var(--text-secondary)]"
                >
                  Ino sedang mengetik…
                </div>
              )}
            </div>
            {error && (
              <p role="alert" className="mt-3 text-sm font-semibold text-[var(--status-danger,#f43f5e)]">
                {error}
              </p>
            )}
          </div>

          <form
            className="flex items-end gap-2 border-t border-[var(--border-default)] px-4 py-3"
            onSubmit={(e) => {
              e.preventDefault();
              send(input);
            }}
          >
            <textarea
              ref={inputRef}
              aria-label="Tulis pertanyaan K3"
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  send(input);
                }
              }}
              placeholder="Tanya soal K3 atau datamu…"
              className="max-h-28 min-w-0 flex-1 resize-none rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-base text-[var(--text-primary)] outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              aria-label="Kirim pertanyaan"
              disabled={busy || !input.trim()}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-white transition-transform active:scale-95 disabled:opacity-40"
            >
              <Send size={18} />
            </button>
          </form>
        </section>
      )}
    </>
  );
}
