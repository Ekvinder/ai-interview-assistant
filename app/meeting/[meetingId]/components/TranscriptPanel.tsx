'use client';

import { useEffect, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { X, Captions } from 'lucide-react';

export interface TranscriptEntry {
  speakerId: string;
  speakerName: string;
  text: string;
  timestamp: number;
  isFinal: boolean;
}

interface TranscriptPanelProps {
  onClose: () => void;
  finalTranscripts: TranscriptEntry[];
  currentInterims: Map<string, TranscriptEntry>;
}

function formatTime(timestamp: number): string {
  const d = new Date(timestamp);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

export default function TranscriptPanel({
  onClose,
  finalTranscripts,
  currentInterims,
}: TranscriptPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const isScrolledUp = useRef(false);

  const handleScroll = () => {
    if (!containerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = containerRef.current;
    isScrolledUp.current = scrollHeight - scrollTop - clientHeight > 50;
  };

  useEffect(() => {
    if (!isScrolledUp.current) {
      bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [finalTranscripts.length, currentInterims.size]);

  const interims = Array.from(currentInterims.values()).filter(
    (t) => t.text.trim().length > 0
  );

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex h-full w-full flex-col border-l border-border bg-card/95 backdrop-blur-md sm:static sm:z-auto sm:w-80 shrink-0">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <Captions className="h-4 w-4 text-primary" />
          <h2 className="text-sm font-semibold text-foreground">Live Transcript</h2>
        </div>
        <Button
          variant="ghost"
          size="icon-sm"
          onClick={onClose}
          aria-label="Close transcript"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      {/* Transcript list */}
      <div
        className="flex-1 min-h-0 space-y-4 overflow-y-auto p-4"
        ref={containerRef}
        onScroll={handleScroll}
      >
        {finalTranscripts.length === 0 && interims.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center px-4">
            <Captions className="mb-2.5 h-8 w-8 text-muted-foreground/30" />
            <p className="text-xs font-medium text-foreground">No transcripts yet</p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Spoken captions streamed on the room transcript channel will appear here.
            </p>
          </div>
        ) : (
          <>
            {finalTranscripts.map((entry, i) => (
              <div
                key={`final-${i}-${entry.timestamp}`}
                className="flex flex-col items-start gap-1 rounded-lg bg-background/40 p-2.5 border border-border/50"
              >
                <div className="flex items-baseline gap-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-foreground">
                    {entry.speakerName}
                  </span>
                  <span className="font-mono text-[10px]">
                    {formatTime(entry.timestamp)}
                  </span>
                </div>
                <p className="text-xs leading-relaxed text-foreground/95">
                  {entry.text}
                </p>
              </div>
            ))}
            {interims.map((entry) => (
              <div
                key={`interim-${entry.speakerId}`}
                className="flex flex-col items-start gap-1 rounded-lg border border-dashed border-primary/30 bg-primary/5 p-2.5 opacity-80"
              >
                <div className="flex items-baseline gap-2 text-[11px] text-muted-foreground">
                  <span className="font-semibold text-primary">
                    {entry.speakerName}
                  </span>
                  <span className="font-mono text-[10px]">
                    {formatTime(entry.timestamp)}
                  </span>
                </div>
                <p className="text-xs italic leading-relaxed text-foreground/85">
                  {entry.text}…
                </p>
              </div>
            ))}
          </>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between border-t border-border bg-muted/30 px-4 py-2.5 shrink-0">
        <div className="flex items-center gap-2 text-[11px] font-medium text-muted-foreground">
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          <span>Listening on room channel</span>
        </div>
      </div>
    </aside>
  );
}
