'use client';

/**
 * WhiteboardPanel
 *
 * Renders the Excalidraw whiteboard in one of two visual modes:
 *   annotationMode=false (default): Sidebar panel with header & lock control.
 *   annotationMode=true: Transparent absolute inset-0 overlay over ScreenShareView.
 */

import { Lock, Unlock, X, PenLine, Eye } from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import WhiteboardCanvas from './WhiteboardCanvas';

import type { WhiteboardPanelProps } from '@/types/whiteboard';
import { getReadOnlyState } from '@/utils/whiteboard';

export default function WhiteboardPanel({
  meetingId,
  isHost,
  whiteboardLocked,
  onToggleLock,
  onClose,
  localIdentity,
  annotationMode = false,
  controllers,
  excalidrawApiRef,
  onLocalChange,
  onStageSize,
}: WhiteboardPanelProps) {
  const readOnly = getReadOnlyState(isHost, whiteboardLocked, localIdentity, controllers);
  const hasPermission = localIdentity ? controllers?.has(localIdentity) ?? false : false;

  if (annotationMode) {
    return (
      <div
        style={{ position: 'absolute', inset: 0, zIndex: 10, pointerEvents: 'none' }}
        aria-label="Annotation overlay"
        role="region"
      >
        {/* Canvas fills the stage exactly via absolute inset-0 */}
        <div style={{ position: 'absolute', inset: 0, pointerEvents: 'auto' }}>
          <WhiteboardCanvas
            readOnly={readOnly}
            localIdentity={localIdentity}
            annotationMode
            excalidrawApiRef={excalidrawApiRef}
            onLocalChange={onLocalChange}
            onStageSize={onStageSize}
          />
        </div>

        {/* Floating toolbar: top-right corner */}
        <div
          className="absolute top-3 right-3 z-20 pointer-events-auto flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B0E16]/85 px-2.5 py-1.5 shadow-xl backdrop-blur-md"
          aria-label="Annotation toolbar"
        >
          <span className="flex items-center gap-1.5 text-xs font-medium text-white/90 select-none">
            <span className="h-2 w-2 rounded-full bg-primary animate-pulse" />
            <PenLine className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
            <span>Annotating</span>
          </span>

          {readOnly && (
            <span className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] text-white/70">
              <Eye className="h-2.5 w-2.5" />
              View only
            </span>
          )}

          {isHost && (
            <Button
              variant="ghost"
              size="icon-xs"
              className="text-white/75 hover:bg-white/10 hover:text-white"
              onClick={onToggleLock}
              title={whiteboardLocked ? 'Unlock annotations' : 'Lock annotations'}
              aria-label={whiteboardLocked ? 'Unlock annotations' : 'Lock annotations'}
            >
              {whiteboardLocked ? (
                <Lock className="h-3.5 w-3.5 text-amber-400" />
              ) : (
                <Unlock className="h-3.5 w-3.5" />
              )}
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon-xs"
            className="text-white/75 hover:bg-white/10 hover:text-white"
            onClick={onClose}
            aria-label="Hide annotation overlay"
          >
            <X className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  }

  return (
    <aside
      className="fixed inset-y-0 right-0 z-40 flex h-full w-full shrink-0 flex-col border-l border-border bg-card sm:static sm:z-auto sm:w-[440px] lg:w-[540px] xl:w-[620px]"
      aria-label="Whiteboard panel"
    >
      <div className="flex items-center justify-between border-b border-border px-4 py-3 shrink-0 bg-[#0B0E16]/80">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary">
            <PenLine className="h-3.5 w-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <h2 className="text-sm font-semibold text-foreground">Whiteboard</h2>
              <Badge
                variant="outline"
                className={
                  readOnly
                    ? 'border-border bg-muted/60 text-[10px] text-muted-foreground'
                    : 'border-emerald-500/25 bg-emerald-500/10 text-[10px] text-emerald-400'
                }
              >
                {isHost ? 'Host' : hasPermission && !whiteboardLocked ? 'Can draw' : 'View only'}
              </Badge>
            </div>
            <p className="font-mono text-[10px] text-muted-foreground truncate">
              Room #{meetingId}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {isHost && (
            <Button
              variant={whiteboardLocked ? 'secondary' : 'outline'}
              size="sm"
              onClick={onToggleLock}
              title={whiteboardLocked ? 'Unlock whiteboard' : 'Lock whiteboard'}
              aria-label={whiteboardLocked ? 'Unlock whiteboard' : 'Lock whiteboard'}
              className="gap-1.5 text-xs"
            >
              {whiteboardLocked ? (
                <>
                  <Lock className="h-3.5 w-3.5 text-amber-400" />
                  <span className="hidden sm:inline">Locked</span>
                </>
              ) : (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Lock</span>
                </>
              )}
            </Button>
          )}

          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close whiteboard"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden bg-[#0F131D]">
        <WhiteboardCanvas
          readOnly={readOnly}
          localIdentity={localIdentity}
          annotationMode={false}
          excalidrawApiRef={excalidrawApiRef}
          onLocalChange={onLocalChange}
          onStageSize={onStageSize}
        />
      </div>
    </aside>
  );
}
