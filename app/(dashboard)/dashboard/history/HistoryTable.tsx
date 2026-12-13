'use client';

import { useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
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
import { Search, FileText, Bot } from 'lucide-react';
import type { Interview } from '@/lib/api';

export function HistoryTable({ interviews }: { interviews: Interview[] }) {
  const [search, setSearch] = useState('');

  const filtered = interviews.filter((item) =>
    item.role.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <Card className="border-border/80 bg-card/60 py-0 overflow-hidden">
      <CardHeader className="flex flex-col gap-4 border-b border-border/70 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative w-full sm:max-w-sm">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by role…"
            className="h-9 bg-background/60 pl-9"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Link href="/dashboard/interview/new">
          <Button size="sm" className="gap-1.5">
            <Bot className="h-3.5 w-3.5" />
            New AI Interview
          </Button>
        </Link>
      </CardHeader>

      <CardContent className="p-0">
        <Table>
          <TableHeader>
            <TableRow className="border-border/70 hover:bg-transparent">
              <TableHead className="pl-5 text-xs font-semibold text-muted-foreground">Role</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground">Type</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground">Difficulty</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground">Duration</TableHead>
              <TableHead className="text-xs font-semibold text-muted-foreground">Status</TableHead>
              <TableHead className="pr-5 text-right text-xs font-semibold text-muted-foreground">Date</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length > 0 ? (
              filtered.map((item) => (
                <TableRow key={item._id} className="border-border/60 hover:bg-muted/40">
                  <TableCell className="pl-5 font-medium">
                    <Link
                      href={`/dashboard/interview/result/${item._id}`}
                      className="text-foreground hover:text-primary hover:underline"
                    >
                      {item.role}
                    </Link>
                  </TableCell>
                  <TableCell className="capitalize text-xs text-muted-foreground">
                    {item.interviewType}
                  </TableCell>
                  <TableCell className="capitalize text-xs text-muted-foreground">
                    {item.difficulty}
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground tabular-nums">
                    {item.actualDuration != null
                      ? `${item.actualDuration} min`
                      : `${item.duration} min planned`}
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={item.status} />
                  </TableCell>
                  <TableCell className="pr-5 text-right text-xs text-muted-foreground">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="p-6">
                  <EmptyState
                    icon={<FileText className="h-5 w-5" />}
                    title={search ? 'No interviews match your search' : 'No interviews yet'}
                    description={
                      search
                        ? 'Try a different role title.'
                        : 'Configure your first AI interview session to practice.'
                    }
                    action={
                      !search ? (
                        <Link href="/dashboard/interview/new">
                          <Button size="sm" variant="outline">
                            Start Interview
                          </Button>
                        </Link>
                      ) : undefined
                    }
                  />
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>

        {filtered.length > 0 && (
          <div className="flex items-center justify-between border-t border-border/70 px-5 py-3 text-xs text-muted-foreground">
            <span>
              Showing {filtered.length} of {interviews.length} interview
              {interviews.length !== 1 ? 's' : ''}
            </span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
