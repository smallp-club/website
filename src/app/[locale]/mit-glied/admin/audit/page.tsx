/**
 * /mit-glied/admin/audit — Audit-Log (V2, Plakat-Sprache).
 */

import { requireAdminWithMfa } from '@/lib/members/auth';
import { createSupabaseServiceClient } from '@/lib/supabase/service';
import type { AdminAuditLogRow } from '@/lib/supabase/types';
import { EndLink, PageHead, Wide } from '@/components/v2/Page';
import { ShellWrap } from '../../_components/MemberShell';
import { MemberPage } from '../../_components/MemberPage';
import { aktionLabel, grundVon, werVon, zielLabel } from '../_components/protokoll';
import ui from '../_components/adminUi.module.css';
import styles from './audit.module.css';
import { fehlerKurz } from '@/lib/fehler';

export const metadata = {
  title: 'admin · audit-log.',
  description: 'historie aller admin-aktionen.',
  robots: { index: false, follow: false },
};

const DATE_TIME = new Intl.DateTimeFormat('de-DE', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  timeZone: 'Europe/Berlin',
});

interface AuditEntry extends AdminAuditLogRow {
  admin_pseudonym?: string;
}

export default async function AdminAuditPage() {
  const session = await requireAdminWithMfa();
  const service = createSupabaseServiceClient();

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const auditTable = service.from('admin_audit_log') as any;
  const { data: logs, error: logsErr } = await auditTable
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  if (logsErr) console.error('[admin-audit]', fehlerKurz(logsErr));

  const rows = (logs as AdminAuditLogRow[] | null) ?? [];

  const adminIds = Array.from(new Set(rows.map((r) => r.admin_id).filter(Boolean)));
  let pseudonymMap: Record<string, string> = {};
  if (adminIds.length > 0) {
    const { data: profiles } = await service
      .from('profiles')
      .select('user_id, pseudonym')
      .in('user_id', adminIds);
    pseudonymMap = Object.fromEntries(
      (profiles as Array<{ user_id: string; pseudonym: string }> | null)?.map(
        (p) => [p.user_id, p.pseudonym]
      ) ?? []
    );
  }

  const enriched: AuditEntry[] = rows.map((r) => ({
    ...r,
    admin_pseudonym: pseudonymMap[r.admin_id],
  }));

  return (
    <ShellWrap session={session} pageLabel="audit-log">
      <MemberPage>
      <PageHead
        eyebrow="audit-log"
        title="wer was wann gemacht hat."
        lead={`${rows.length} aktion${rows.length === 1 ? '' : 'en'} sichtbar, neueste zuerst. hartes limit 200.`}
        size="klein"
      />

      <Wide label="chronologisch">
        <h2 className={ui.blockTitle}>chronologisch</h2>
        {enriched.length === 0 ? (
          <p className={ui.empty}>
            noch keine admin-aktion. sobald jemand approved, rejected oder bant,
            taucht es hier auf.
          </p>
        ) : (
          <ul className={ui.rows} role="list">
            {enriched.map((entry) => (
              <li key={entry.id} className={ui.row}>
                <div className={[ui.rowStatic, styles.entry].join(' ')}>
                  <span className={ui.action} data-action={entry.action}>
                    {aktionLabel(entry)}
                  </span>
                  <span className={styles.target}>
                    {werVon(entry) ?? zielLabel(entry.target_type)}
                  </span>
                  <span className={styles.who}>
                    <span className={styles.admin}>{entry.admin_pseudonym ?? 'unbekannt'}</span>
                    <span className={ui.mono} title={entry.target_id}>
                      {entry.target_id.slice(0, 8)}…
                    </span>
                  </span>
                  <span className={[ui.time, styles.when].join(' ')}>
                    {DATE_TIME.format(new Date(entry.created_at))}
                  </span>
                  {grundVon(entry) && <p className={styles.grund}>grund: {grundVon(entry)}</p>}
                </div>
              </li>
            ))}
          </ul>
        )}
      </Wide>

      <EndLink line="zurück" href="/mit-glied/admin" label="zum dashboard" />
      </MemberPage>
    </ShellWrap>
  );
}
