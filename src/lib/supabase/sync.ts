import type { SupabaseClient } from '@supabase/supabase-js';
import {
  DEFAULT_EMERGENCY_CONTACTS,
  createEmptyDatabase,
  createSeedDatabase,
} from '@/lib/hse/constants';
import type {
  ApdItem,
  ApdLog,
  AparUnit,
  AuditRecord,
  ComplianceItem,
  DailyInspectionRecord,
  FindingRecord,
  HseDatabase,
  IbprRecord,
  IncidentRecord,
  InspectionRecord,
  ManpowerLog,
  TbmRecord,
  WorkPermit,
  WorkProgram,
} from '@/types/hse';

export type SchemaMode = 'normalized' | 'legacy_json' | 'local';

function isMissingRelationError(err: { code?: string; message?: string } | null): boolean {
  if (!err) return false;
  const code = err.code || '';
  const msg = (err.message || '').toLowerCase();
  return (
    code === '42P01' ||
    code === 'PGRST205' ||
    msg.includes('does not exist') ||
    msg.includes('could not find the table')
  );
}

/**
 * Muat database dari tabel relasional Supabase jika skema v2 sudah dijalankan;
 * jika belum, fallback otomatis ke tabel snapshot `k3_data` dari v1.
 */
export async function loadFromSupabase(
  sb: SupabaseClient,
  userId: string
): Promise<{ db: HseDatabase | null; mode: SchemaMode }> {
  // 1. Cek tabel relasional v2 terlebih dahulu
  const { data: findingsRows, error: probeErr } = await sb
    .from('findings')
    .select('*')
    .eq('user_id', userId);

  if (!probeErr) {
    const [
      inspRes,
      dailyRes,
      incRes,
      yhRes,
      ibprRes,
      apdRes,
      apdLogRes,
      permitRes,
      aparRes,
      mpRes,
      compRes,
      auditRes,
      progRes,
      tbmRes,
    ] = await Promise.all([
      sb.from('inspections').select('*').eq('user_id', userId),
      sb.from('daily_inspections').select('*').eq('user_id', userId),
      sb.from('incidents').select('*').eq('user_id', userId),
      sb.from('year_hours').select('*').eq('user_id', userId),
      sb.from('ibpr_items').select('*').eq('user_id', userId),
      sb.from('apd_items').select('*').eq('user_id', userId),
      sb.from('apd_logs').select('*').eq('user_id', userId),
      sb.from('work_permits').select('*').eq('user_id', userId),
      sb.from('apar_units').select('*').eq('user_id', userId),
      sb.from('manpower_logs').select('*').eq('user_id', userId),
      sb.from('compliance_items').select('*').eq('user_id', userId),
      sb.from('audits').select('*').eq('user_id', userId),
      sb.from('work_programs').select('*').eq('user_id', userId),
      sb.from('tbm_logs').select('*').eq('user_id', userId),
    ]);

    const totalCount =
      (findingsRows?.length || 0) +
      (inspRes.data?.length || 0) +
      (dailyRes.data?.length || 0) +
      (incRes.data?.length || 0) +
      (ibprRes.data?.length || 0) +
      (apdRes.data?.length || 0) +
      (permitRes.data?.length || 0) +
      (aparRes.data?.length || 0) +
      (compRes.data?.length || 0) +
      (progRes.data?.length || 0) +
      (tbmRes.data?.length || 0);

    // Jika tabel v2 kosong, cek apakah ada data lama di k3_data untuk dimigrasikan
    if (totalCount === 0) {
      const { data: legacy } = await sb
        .from('k3_data')
        .select('data')
        .eq('user_id', userId)
        .maybeSingle();
      if (legacy?.data && Object.keys(legacy.data).length > 0) {
        const merged = { ...createEmptyDatabase(), ...(legacy.data as Partial<HseDatabase>) };
        await syncNormalizedToSupabase(sb, userId, merged);
        return { db: merged, mode: 'normalized' };
      }
      return { db: null, mode: 'normalized' };
    }

    const yearHours: HseDatabase['yearHours'] = {};
    for (const row of yhRes.data || []) {
      yearHours[String(row.year)] = {
        hours: Number(row.hours) || 0,
        exposed: Number(row.exposed) || 0,
      };
    }

    const db: HseDatabase = {
      inspections: (inspRes.data || []).map(
        (r): InspectionRecord => ({
          id: r.id,
          date: r.date,
          area: r.area,
          type: r.type,
          by: r.inspector || '',
          note: r.note || '',
          items: Array.isArray(r.items) ? r.items : [],
        })
      ),
      daily: (dailyRes.data || []).map(
        (r): DailyInspectionRecord => ({
          id: r.id,
          date: r.date,
          shift: r.shift,
          area: r.area,
          by: r.inspector || '',
          items: Array.isArray(r.items) ? r.items : [],
          note: r.note || '',
          foto: r.photo_url || '',
        })
      ),
      findings: (findingsRows || []).map(
        (r): FindingRecord => ({
          id: r.id,
          date: r.date,
          location: r.location || '',
          desc: r.description,
          freq: r.freq,
          sev: r.sev,
          cat: r.category,
          pic: r.pic || '',
          deadline: r.deadline || '',
          status: r.status,
          source: r.source || 'Manual',
          foto: r.photo_url || '',
          actionNote: r.action_note || '',
          closedFoto: r.closed_photo_url || '',
          closedAt: r.closed_at || '',
        })
      ),
      incidents: (incRes.data || []).map(
        (r): IncidentRecord => ({
          id: r.id,
          date: r.date,
          jenis: r.jenis,
          victim: r.victim || '',
          cat: r.category,
          ltDays: Number(r.lt_days) || 0,
          lti: Boolean(r.lti),
          loc: r.location || '',
          desc: r.description || '',
        })
      ),
      yearHours,
      ibpr: (ibprRes.data || []).map((r): IbprRecord => {
        // Field Fine-Kinney dikemas di akhir kolom pengendalian (tabel lama tanpa kolom baru)
        const raw = r.pengendalian || '';
        const marker = '\n[IBPR-FK]';
        const idx = raw.lastIndexOf(marker);
        let extra: Partial<IbprRecord> = {};
        let pengendalian = raw;
        if (idx >= 0) {
          try { extra = JSON.parse(raw.slice(idx + marker.length)); } catch { extra = {}; }
          pengendalian = raw.slice(0, idx);
        }
        return {
          id: r.id,
          area: r.area,
          bahaya: r.bahaya,
          risiko: r.risiko,
          frekuensi: r.frekuensi,
          keparahan: r.keparahan,
          pengendalian,
          contoh: Boolean(r.is_sample),
          ...extra,
        };
      }),
      apd: (apdRes.data || []).map(
        (r): ApdItem => ({
          id: r.id,
          name: r.name,
          stock: Number(r.stock) || 0,
        })
      ),
      apdLog: (apdLogRes.data || []).map(
        (r): ApdLog => ({
          id: r.id,
          apdId: r.apd_id,
          date: r.date,
          worker: r.worker,
          qty: Number(r.qty) || 1,
        })
      ),
      permits: (permitRes.data || []).map(
        (r): WorkPermit => ({
          id: r.id,
          no: r.permit_no,
          jenis: r.jenis,
          lokasi: r.lokasi || '',
          pic: r.pic || '',
          date: r.issued_date,
          expiry: r.expiry_date || '',
          status: r.status,
          precautions: Array.isArray(r.precautions) ? r.precautions : [],
          notes: r.notes || '',
        })
      ),
      apar: (aparRes.data || []).map(
        (r): AparUnit => ({
          id: r.id,
          kode: r.kode,
          lokasi: r.lokasi || '',
          jenis: r.jenis,
          ukuran: r.ukuran || '',
          exp: r.exp_date || '',
          kondisi: r.kondisi,
        })
      ),
      manpower: (mpRes.data || []).map(
        (r): ManpowerLog => ({
          id: r.id,
          date: r.date,
          area: r.area,
          hadir: Number(r.hadir) || 0,
          absen: Number(r.absen) || 0,
          note: r.note || '',
        })
      ),
      compliance: (compRes.data || []).map(
        (r): ComplianceItem => ({
          id: r.id,
          jenis: r.jenis,
          nama: r.nama,
          objek: r.objek || '',
          due: r.due_date || '',
          ket: r.regulasi || '',
          status: r.status,
        })
      ),
      audits: (auditRes.data || []).map(
        (r): AuditRecord => ({
          id: r.id,
          date: r.date,
          area: r.area,
          auditor: r.auditor || '',
          jenis: r.jenis,
          status: r.status,
          temuan: Number(r.temuan_count) || 0,
          note: r.note || '',
        })
      ),
      programs: (progRes.data || []).map(
        (r): WorkProgram => ({
          id: r.id,
          name: r.name,
          pic: r.pic || '',
          month: r.schedule || '',
          status: r.status,
        })
      ),
      tbm: (tbmRes.data || []).map(
        (r): TbmRecord => ({
          id: r.id,
          date: r.date,
          area: r.area,
          speaker: r.speaker || '',
          topic: r.topic,
          participants: Number(r.participants) || 0,
          hazards: r.hazards || '',
          notes: r.notes || '',
        })
      ),
      emergencyContacts: DEFAULT_EMERGENCY_CONTACTS,
      customOptions: {},
    };
    return { db, mode: 'normalized' };
  }

  // 2. Fallback ke tabel k3_data v1 jika tabel ternormalisasi belum dibuat
  if (isMissingRelationError(probeErr)) {
    const { data, error } = await sb
      .from('k3_data')
      .select('data')
      .eq('user_id', userId)
      .maybeSingle();
    if (error) throw error;
    if (data?.data && Object.keys(data.data).length > 0) {
      return {
        db: { ...createSeedDatabase(), ...createEmptyDatabase(), ...(data.data as Partial<HseDatabase>) },
        mode: 'legacy_json',
      };
    }
    return { db: null, mode: 'legacy_json' };
  }

  throw probeErr;
}

async function replaceTableRows(
  sb: SupabaseClient,
  table: string,
  userId: string,
  rows: Record<string, unknown>[]
) {
  const { error: delErr } = await sb.from(table).delete().eq('user_id', userId);
  if (delErr) throw delErr;
  if (rows.length > 0) {
    const { error: insErr } = await sb.from(table).insert(rows);
    if (insErr) throw insErr;
  }
}

export async function syncNormalizedToSupabase(
  sb: SupabaseClient,
  userId: string,
  db: HseDatabase
): Promise<void> {
  await Promise.all([
    replaceTableRows(
      sb,
      'inspections',
      userId,
      db.inspections.map((r) => ({
        id: r.id,
        user_id: userId,
        date: r.date,
        area: r.area,
        type: r.type,
        inspector: r.by,
        note: r.note,
        items: r.items,
      }))
    ),
    replaceTableRows(
      sb,
      'daily_inspections',
      userId,
      db.daily.map((r) => ({
        id: r.id,
        user_id: userId,
        date: r.date,
        shift: r.shift,
        area: r.area,
        inspector: r.by,
        items: r.items,
        note: r.note,
        photo_url: r.foto || '',
      }))
    ),
    replaceTableRows(
      sb,
      'findings',
      userId,
      db.findings.map((r) => ({
        id: r.id,
        user_id: userId,
        date: r.date,
        location: r.location,
        description: r.desc,
        freq: r.freq,
        sev: r.sev,
        category: r.cat,
        pic: r.pic,
        deadline: r.deadline || null,
        status: r.status,
        source: r.source,
        photo_url: r.foto || '',
        action_note: r.actionNote || '',
        closed_photo_url: r.closedFoto || '',
        closed_at: r.closedAt || null,
      }))
    ),
    replaceTableRows(
      sb,
      'incidents',
      userId,
      db.incidents.map((r) => ({
        id: r.id,
        user_id: userId,
        date: r.date,
        jenis: r.jenis,
        victim: r.victim,
        category: r.cat,
        lt_days: r.ltDays,
        lti: r.lti,
        location: r.loc,
        description: r.desc,
      }))
    ),
    replaceTableRows(
      sb,
      'year_hours',
      userId,
      Object.entries(db.yearHours).map(([year, yh]) => ({
        id: `${userId}_${year}`,
        user_id: userId,
        year: Number(year),
        hours: yh.hours,
        exposed: yh.exposed,
      }))
    ),
    replaceTableRows(
      sb,
      'ibpr_items',
      userId,
      db.ibpr.map((r) => ({
        id: r.id,
        user_id: userId,
        area: r.area,
        bahaya: r.bahaya,
        risiko: r.risiko,
        frekuensi: r.frekuensi,
        keparahan: r.keparahan,
        pengendalian:
          (r.pengendalianAda ?? r.pengendalian ?? '') +
          '\n[IBPR-FK]' +
          JSON.stringify({
            aktivitas: r.aktivitas, rutin: r.rutin,
            pengendalianAda: r.pengendalianAda,
            pengendalianTambahan: r.pengendalianTambahan,
            pAwal: r.pAwal, fAwal: r.fAwal, sAwal: r.sAwal,
            pSisa: r.pSisa, fSisa: r.fSisa, sSisa: r.sSisa,
          }),
        is_sample: Boolean(r.contoh),
      }))
    ),
    replaceTableRows(
      sb,
      'apd_items',
      userId,
      db.apd.map((r) => ({
        id: r.id,
        user_id: userId,
        name: r.name,
        stock: r.stock,
      }))
    ),
    replaceTableRows(
      sb,
      'apd_logs',
      userId,
      db.apdLog.map((r) => ({
        id: r.id,
        user_id: userId,
        apd_id: r.apdId,
        date: r.date,
        worker: r.worker,
        qty: r.qty,
      }))
    ),
    replaceTableRows(
      sb,
      'work_permits',
      userId,
      db.permits.map((r) => ({
        id: r.id,
        user_id: userId,
        permit_no: r.no,
        jenis: r.jenis,
        lokasi: r.lokasi,
        pic: r.pic,
        issued_date: r.date,
        expiry_date: r.expiry || null,
        status: r.status,
        precautions: r.precautions || [],
        notes: r.notes || '',
      }))
    ),
    replaceTableRows(
      sb,
      'apar_units',
      userId,
      db.apar.map((r) => ({
        id: r.id,
        user_id: userId,
        kode: r.kode,
        lokasi: r.lokasi,
        jenis: r.jenis,
        ukuran: r.ukuran,
        exp_date: r.exp || null,
        kondisi: r.kondisi,
      }))
    ),
    replaceTableRows(
      sb,
      'manpower_logs',
      userId,
      db.manpower.map((r) => ({
        id: r.id,
        user_id: userId,
        date: r.date,
        area: r.area,
        hadir: r.hadir,
        absen: r.absen,
        note: r.note,
      }))
    ),
    replaceTableRows(
      sb,
      'compliance_items',
      userId,
      db.compliance.map((r) => ({
        id: r.id,
        user_id: userId,
        jenis: r.jenis,
        nama: r.nama,
        objek: r.objek,
        due_date: r.due || null,
        regulasi: r.ket,
        status: r.status,
      }))
    ),
    replaceTableRows(
      sb,
      'audits',
      userId,
      db.audits.map((r) => ({
        id: r.id,
        user_id: userId,
        date: r.date,
        area: r.area,
        auditor: r.auditor,
        jenis: r.jenis,
        status: r.status,
        temuan_count: r.temuan,
        note: r.note,
      }))
    ),
    replaceTableRows(
      sb,
      'work_programs',
      userId,
      db.programs.map((r) => ({
        id: r.id,
        user_id: userId,
        name: r.name,
        pic: r.pic,
        schedule: r.month,
        status: r.status,
      }))
    ),
    replaceTableRows(
      sb,
      'tbm_logs',
      userId,
      (db.tbm || []).map((r) => ({
        id: r.id,
        user_id: userId,
        date: r.date,
        area: r.area,
        speaker: r.speaker,
        topic: r.topic,
        participants: r.participants,
        hazards: r.hazards,
        notes: r.notes || '',
      }))
    ),
  ]);
}

export async function saveToSupabase(
  sb: SupabaseClient,
  userId: string,
  db: HseDatabase,
  preferredMode: SchemaMode
): Promise<SchemaMode> {
  if (preferredMode === 'normalized') {
    try {
      await syncNormalizedToSupabase(sb, userId, db);
      // Update mirror k3_data juga jika tabel ada (abaikan error jika tidak ada)
      await sb
        .from('k3_data')
        .upsert({ user_id: userId, data: db, updated_at: new Date().toISOString() });
      return 'normalized';
    } catch (err) {
      if (isMissingRelationError(err as { code?: string; message?: string })) {
        const { error } = await sb
          .from('k3_data')
          .upsert({ user_id: userId, data: db, updated_at: new Date().toISOString() });
        if (error) throw error;
        return 'legacy_json';
      }
      throw err;
    }
  }

  const { error } = await sb
    .from('k3_data')
    .upsert({ user_id: userId, data: db, updated_at: new Date().toISOString() });
  if (error) throw error;
  return 'legacy_json';
}

export async function uploadEvidencePhoto(
  sb: SupabaseClient | null,
  userId: string | null,
  blob: Blob,
  fallbackDataUrl: string,
  folder = 'daily'
): Promise<string> {
  if (!sb || !userId || userId === 'local-demo') {
    return fallbackDataUrl;
  }
  try {
    const filePath = `${userId}/${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.jpg`;
    const { error } = await sb.storage
      .from('hse-evidence')
      .upload(filePath, blob, { contentType: 'image/jpeg', upsert: false });
    if (error) return fallbackDataUrl;
    const { data } = sb.storage.from('hse-evidence').getPublicUrl(filePath);
    return data.publicUrl || fallbackDataUrl;
  } catch {
    return fallbackDataUrl;
  }
}
