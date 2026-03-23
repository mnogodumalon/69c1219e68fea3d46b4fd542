import { useState, useMemo } from 'react';
import { useDashboardData } from '@/hooks/useDashboardData';
import type { Dateneingabe } from '@/types/app';
import { LivingAppsService } from '@/services/livingAppsService';
import { DateneingabeDialog } from '@/components/dialogs/DateneingabeDialog';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { StatCard } from '@/components/StatCard';
import { AI_PHOTO_SCAN, AI_PHOTO_LOCATION } from '@/config/ai-features';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import {
  IconAlertCircle,
  IconPlus,
  IconPencil,
  IconTrash,
  IconSearch,
  IconMail,
  IconUsers,
  IconInbox,
  IconUser,
} from '@tabler/icons-react';
import { formatDate } from '@/lib/formatters';

export default function DashboardOverview() {
  const { dateneingabe, loading, error, fetchAll } = useDashboardData();

  const [dialogOpen, setDialogOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<Dateneingabe | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Dateneingabe | null>(null);
  const [selectedEntry, setSelectedEntry] = useState<Dateneingabe | null>(null);
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    if (!search.trim()) return dateneingabe;
    const q = search.toLowerCase();
    return dateneingabe.filter(r =>
      (r.fields.vorname ?? '').toLowerCase().includes(q) ||
      (r.fields.nachname ?? '').toLowerCase().includes(q) ||
      (r.fields.email ?? '').toLowerCase().includes(q) ||
      (r.fields.nachricht ?? '').toLowerCase().includes(q)
    );
  }, [dateneingabe, search]);

  const uniqueEmails = useMemo(() => {
    const emails = new Set(dateneingabe.map(r => r.fields.email).filter(Boolean));
    return emails.size;
  }, [dateneingabe]);

  const withMessage = useMemo(() =>
    dateneingabe.filter(r => r.fields.nachricht && r.fields.nachricht.trim().length > 0).length,
    [dateneingabe]
  );

  if (loading) return <DashboardSkeleton />;
  if (error) return <DashboardError error={error} onRetry={fetchAll} />;

  async function handleDelete() {
    if (!deleteTarget) return;
    await LivingAppsService.deleteDateneingabeEntry(deleteTarget.record_id);
    if (selectedEntry?.record_id === deleteTarget.record_id) setSelectedEntry(null);
    setDeleteTarget(null);
    fetchAll();
  }

  function openCreate() {
    setEditRecord(null);
    setDialogOpen(true);
  }

  function openEdit(r: Dateneingabe) {
    setEditRecord(r);
    setDialogOpen(true);
  }

  const displayName = (r: Dateneingabe) => {
    const parts = [r.fields.vorname, r.fields.nachname].filter(Boolean);
    return parts.length > 0 ? parts.join(' ') : '—';
  };

  const initials = (r: Dateneingabe) => {
    const v = r.fields.vorname?.[0] ?? '';
    const n = r.fields.nachname?.[0] ?? '';
    return (v + n).toUpperCase() || '?';
  };

  return (
    <div className="space-y-6">
      {/* Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          title="Einträge gesamt"
          value={String(dateneingabe.length)}
          description="Alle Dateneingaben"
          icon={<IconInbox size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Eindeutige E-Mails"
          value={String(uniqueEmails)}
          description="Verschiedene Absender"
          icon={<IconMail size={18} className="text-muted-foreground" />}
        />
        <StatCard
          title="Mit Nachricht"
          value={String(withMessage)}
          description="Einträge mit Text"
          icon={<IconUsers size={18} className="text-muted-foreground" />}
        />
      </div>

      {/* Main Panel */}
      <div className="rounded-[27px] bg-card shadow-lg overflow-hidden">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-6 pt-5 pb-4 border-b border-border">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Dateneingaben</h2>
            <p className="text-sm text-muted-foreground">{filtered.length} Einträge</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            <div className="relative">
              <IconSearch size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground shrink-0" />
              <Input
                placeholder="Suchen..."
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="pl-8 h-9 w-48 sm:w-64"
              />
            </div>
            <Button size="sm" onClick={openCreate}>
              <IconPlus size={16} className="mr-1.5 shrink-0" />
              Neu
            </Button>
          </div>
        </div>

        {/* Split layout: list + detail */}
        <div className="flex flex-col lg:flex-row min-h-[420px]">
          {/* Entry list */}
          <div className={`${selectedEntry ? 'lg:w-1/2 xl:w-2/5' : 'w-full'} overflow-y-auto border-r border-border`} style={{ maxHeight: '600px' }}>
            {filtered.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 gap-3 text-center">
                <IconInbox size={48} stroke={1.5} className="text-muted-foreground" />
                <p className="text-sm text-muted-foreground">
                  {search ? 'Keine Ergebnisse gefunden.' : 'Noch keine Einträge vorhanden.'}
                </p>
                {!search && (
                  <Button size="sm" variant="outline" onClick={openCreate}>
                    <IconPlus size={15} className="mr-1.5" /> Ersten Eintrag anlegen
                  </Button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-border">
                {filtered.map(r => (
                  <li
                    key={r.record_id}
                    onClick={() => setSelectedEntry(selectedEntry?.record_id === r.record_id ? null : r)}
                    className={`flex items-start gap-3 px-5 py-4 cursor-pointer transition-colors ${
                      selectedEntry?.record_id === r.record_id
                        ? 'bg-primary/5 border-l-2 border-l-primary'
                        : 'hover:bg-muted/40'
                    }`}
                  >
                    {/* Avatar */}
                    <div className="w-9 h-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-sm font-semibold shrink-0">
                      {initials(r)}
                    </div>
                    {/* Content */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-foreground text-sm truncate">{displayName(r)}</span>
                        {r.fields.email && (
                          <span className="text-xs text-muted-foreground truncate max-w-[160px]">{r.fields.email}</span>
                        )}
                      </div>
                      {r.fields.nachricht && (
                        <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{r.fields.nachricht}</p>
                      )}
                      <p className="text-xs text-muted-foreground/60 mt-1">{formatDate(r.createdat)}</p>
                    </div>
                    {/* Actions */}
                    <div className="flex gap-1 shrink-0">
                      <button
                        onClick={e => { e.stopPropagation(); openEdit(r); }}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-primary/10 text-muted-foreground hover:text-primary transition-colors"
                        title="Bearbeiten"
                      >
                        <IconPencil size={15} />
                      </button>
                      <button
                        onClick={e => { e.stopPropagation(); setDeleteTarget(r); }}
                        className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition-colors"
                        title="Löschen"
                      >
                        <IconTrash size={15} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Detail Panel */}
          {selectedEntry && (
            <div className="lg:flex-1 p-6 overflow-y-auto" style={{ maxHeight: '600px' }}>
              <div className="flex items-start justify-between gap-3 mb-5">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-12 h-12 rounded-full bg-primary/10 text-primary flex items-center justify-center text-base font-bold shrink-0">
                    {initials(selectedEntry)}
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-semibold text-foreground text-base truncate">{displayName(selectedEntry)}</h3>
                    <p className="text-sm text-muted-foreground truncate">{selectedEntry.fields.email ?? '—'}</p>
                  </div>
                </div>
                <div className="flex gap-1.5 shrink-0">
                  <Button size="sm" variant="outline" onClick={() => openEdit(selectedEntry)}>
                    <IconPencil size={14} className="mr-1.5 shrink-0" /> Bearbeiten
                  </Button>
                  <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => setDeleteTarget(selectedEntry)}>
                    <IconTrash size={14} className="shrink-0" />
                  </Button>
                </div>
              </div>

              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <DetailField label="Vorname" value={selectedEntry.fields.vorname} icon={<IconUser size={14} className="shrink-0" />} />
                  <DetailField label="Nachname" value={selectedEntry.fields.nachname} icon={<IconUser size={14} className="shrink-0" />} />
                </div>
                <DetailField
                  label="E-Mail-Adresse"
                  value={selectedEntry.fields.email}
                  icon={<IconMail size={14} className="shrink-0" />}
                  href={selectedEntry.fields.email ? `mailto:${selectedEntry.fields.email}` : undefined}
                />
                {selectedEntry.fields.nachricht && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">Nachricht</p>
                    <div className="rounded-xl bg-muted/40 p-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap">
                      {selectedEntry.fields.nachricht}
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-2 pt-2 border-t border-border">
                  <Badge variant="secondary" className="text-xs font-normal">
                    Erstellt: {formatDate(selectedEntry.createdat)}
                  </Badge>
                  {selectedEntry.updatedat && (
                    <Badge variant="outline" className="text-xs font-normal">
                      Geändert: {formatDate(selectedEntry.updatedat)}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Dialogs */}
      <DateneingabeDialog
        open={dialogOpen}
        onClose={() => { setDialogOpen(false); setEditRecord(null); }}
        onSubmit={async (fields) => {
          if (editRecord) {
            await LivingAppsService.updateDateneingabeEntry(editRecord.record_id, fields);
          } else {
            await LivingAppsService.createDateneingabeEntry(fields);
          }
          fetchAll();
        }}
        defaultValues={editRecord?.fields}
        enablePhotoScan={AI_PHOTO_SCAN['Dateneingabe']}
        enablePhotoLocation={AI_PHOTO_LOCATION['Dateneingabe']}
      />

      <ConfirmDialog
        open={!!deleteTarget}
        title="Eintrag löschen"
        description={`Möchten Sie den Eintrag von ${deleteTarget ? displayName(deleteTarget) : ''} wirklich löschen? Diese Aktion kann nicht rückgängig gemacht werden.`}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </div>
  );
}

function DetailField({
  label,
  value,
  icon,
  href,
}: {
  label: string;
  value?: string;
  icon?: React.ReactNode;
  href?: string;
}) {
  return (
    <div>
      <p className="text-xs font-medium text-muted-foreground mb-1 uppercase tracking-wide">{label}</p>
      <div className="flex items-center gap-1.5">
        {icon && <span className="text-muted-foreground">{icon}</span>}
        {href ? (
          <a href={href} className="text-sm text-primary hover:underline truncate">{value ?? '—'}</a>
        ) : (
          <span className="text-sm text-foreground">{value ?? '—'}</span>
        )}
      </div>
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[...Array(3)].map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}
      </div>
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-9 w-36" />
      </div>
      <Skeleton className="h-64 rounded-2xl" />
    </div>
  );
}

function DashboardError({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="flex flex-col items-center justify-center py-24 gap-4">
      <div className="w-12 h-12 rounded-2xl bg-destructive/10 flex items-center justify-center">
        <IconAlertCircle size={22} className="text-destructive" />
      </div>
      <div className="text-center">
        <h3 className="font-semibold text-foreground mb-1">Fehler beim Laden</h3>
        <p className="text-sm text-muted-foreground max-w-xs">{error.message}</p>
      </div>
      <Button variant="outline" size="sm" onClick={onRetry}>Erneut versuchen</Button>
    </div>
  );
}
