'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { StatusBadge } from '@/components/shared/StatusBadge';
import { EmptyState } from '@/components/shared/EmptyState';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Search,
  History,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  Users,
  AlertCircle,
  Hash,
} from 'lucide-react';
import { useMeetings } from '@/hooks/useMeetings';
import { toast } from 'sonner';

interface HistoryMeetingItem {
  _id: { toString(): string } | string;
  title: string;
  meetingId: string;
  status: string;
  scheduledFor?: string | Date;
  createdAt: string | Date;
  endedAt?: string | Date;
  duration?: number;
  participants?: unknown[];
}

export function MeetingHistoryTable() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const { data, loading, error, setPage, refresh } = useMeetings({
    type: 'history',
    limit: 10,
  });

  const meetings = (data?.meetings || []) as unknown as HistoryMeetingItem[];

  const filtered = meetings.filter((item) => {
    const q = search.toLowerCase();
    const matchesSearch =
      item.title?.toLowerCase().includes(q) ||
      item.meetingId?.toLowerCase().includes(q);
    const matchesStatus = statusFilter === 'all' || item.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const handleCopyId = (meetingId: string) => {
    navigator.clipboard
      .writeText(meetingId)
      .then(() => toast.success(`Copied meeting ID ${meetingId}`))
      .catch(() => toast.error('Failed to copy ID'));
  };

  return (
    <div className="space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title or meeting ID…"
            className="h-9 bg-background/60 pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <div className="flex items-center gap-2">
          <label htmlFor="history-status-filter" className="text-xs text-muted-foreground">
            Status
          </label>
          <select
            id="history-status-filter"
            className="h-9 rounded-lg border border-input bg-background/60 px-3 text-xs font-medium text-foreground focus:outline-none focus:ring-2 focus:ring-ring"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="all">All statuses</option>
            <option value="ended">Ended</option>
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2.5 p-4">
          {[1, 2, 3, 4, 5].map((i) => (
            <Skeleton key={i} className="h-12 w-full rounded-lg" />
          ))}
        </div>
      ) : error ? (
        <div className="m-4 flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/10 p-8 text-center text-destructive">
          <AlertCircle className="h-6 w-6 mb-2" />
          <p className="text-sm font-medium">{error}</p>
          <Button variant="outline" size="sm" className="mt-4" onClick={refresh}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          <Table>
            <TableHeader>
              <TableRow className="border-border/70 hover:bg-transparent">
                <TableHead className="pl-5 text-xs font-semibold text-muted-foreground">Title</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Meeting ID</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Status</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Date</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Duration</TableHead>
                <TableHead className="text-xs font-semibold text-muted-foreground">Participants</TableHead>
                <TableHead className="pr-5 text-right text-xs font-semibold text-muted-foreground">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.length > 0 ? (
                filtered.map((item) => {
                  const rowDate = new Date(item.endedAt || item.scheduledFor || item.createdAt);
                  return (
                    <TableRow key={String(item._id)} className="border-border/60 hover:bg-muted/40">
                      <TableCell className="pl-5 font-medium text-foreground">
                        {item.title}
                      </TableCell>
                      <TableCell>
                        <button
                          type="button"
                          onClick={() => handleCopyId(item.meetingId)}
                          className="inline-flex items-center gap-1 rounded-md border border-border/80 bg-muted/50 px-2 py-0.5 font-mono text-[11px] text-muted-foreground transition-colors hover:text-foreground"
                          title="Copy meeting ID"
                        >
                          <Hash className="h-3 w-3" />
                          {item.meetingId}
                          <Copy className="ml-0.5 h-2.5 w-2.5 opacity-60" />
                        </button>
                      </TableCell>
                      <TableCell>
                        <StatusBadge status={item.status} />
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        {rowDate.toLocaleDateString(undefined, {
                          month: 'short',
                          day: 'numeric',
                          year: 'numeric',
                        })}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground tabular-nums">
                        {item.duration ? `${item.duration} min` : '—'}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {item.participants?.length || 0}
                        </span>
                      </TableCell>
                      <TableCell className="pr-5 text-right">
                        <Link href={`/meeting/${item.meetingId}`}>
                          <Button variant="outline" size="sm" className="gap-1.5">
                            <Eye className="h-3.5 w-3.5" />
                            View
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  );
                })
              ) : (
                <TableRow>
                  <TableCell colSpan={7} className="p-6">
                    <EmptyState
                      icon={<History className="h-5 w-5" />}
                      title={
                        search || statusFilter !== 'all'
                          ? 'No meetings match your filters'
                          : 'No meeting history yet'
                      }
                      description={
                        search || statusFilter !== 'all'
                          ? 'Try clearing your search query or changing the status filter.'
                          : 'Once you host or join a meeting that concludes, it will appear here.'
                      }
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>

          {data && data.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
              <span>
                Page {data.page} of {data.totalPages} · {data.total} total
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="gap-1"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={data.page >= data.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="gap-1"
                >
                  Next
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
