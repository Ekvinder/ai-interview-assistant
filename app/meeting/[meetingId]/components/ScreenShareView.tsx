'use client';

/**
 * ScreenShareView
 *
 * Renders the screen-share video track with an aspect-ratio-fitted stage
 * so annotation overlays match the exact visible shared screen rectangle.
 */

import { useEffect, useMemo, useRef, useState } from 'react';
import { VideoTrack } from '@livekit/components-react';
import type { TrackReferenceOrPlaceholder } from '@livekit/components-react';
import { Button } from '@/components/ui/button';
import { Monitor, MonitorOff } from 'lucide-react';

interface ScreenShareViewProps {
  screenShareTrackRef: TrackReferenceOrPlaceholder;
  sharerName: string;
  onStopShare?: () => void;
  isLocalSharer: boolean;
  children?: React.ReactNode;
  onStageSize?: (size: { width: number; height: number }) => void;
}

export default function ScreenShareView({
  screenShareTrackRef,
  sharerName,
  onStopShare,
  isLocalSharer,
  children,
  onStageSize,
}: ScreenShareViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [parentSize, setParentSize] = useState({ width: 0, height: 0 });
  const [videoSize, setVideoSize] = useState({ width: 0, height: 0 });

  const hasTrack =
    'publication' in screenShareTrackRef &&
    !!screenShareTrackRef.publication &&
    !screenShareTrackRef.publication.isMuted;

  useEffect(() => {
    if (!containerRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) {
        setParentSize({ width: entry.contentRect.width, height: entry.contentRect.height });
      }
    });
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!containerRef.current) return;

    let videoEl: HTMLVideoElement | null = null;
    let intrinsicObserver: ResizeObserver | null = null;
    let pollTimer: ReturnType<typeof setInterval> | null = null;

    const readIntrinsic = () => {
      if (videoEl && videoEl.videoWidth > 0 && videoEl.videoHeight > 0) {
        setVideoSize({ width: videoEl.videoWidth, height: videoEl.videoHeight });
        if (pollTimer) {
          clearInterval(pollTimer);
          pollTimer = null;
        }
      }
    };

    const setupVideo = (v: HTMLVideoElement) => {
      if (videoEl === v) return;
      if (videoEl) {
        videoEl.removeEventListener('resize', readIntrinsic);
        videoEl.removeEventListener('loadedmetadata', readIntrinsic);
        videoEl.removeEventListener('loadeddata', readIntrinsic);
        videoEl.removeEventListener('canplay', readIntrinsic);
        intrinsicObserver?.disconnect();
      }
      if (pollTimer) clearInterval(pollTimer);

      videoEl = v;
      videoEl.addEventListener('resize', readIntrinsic);
      videoEl.addEventListener('loadedmetadata', readIntrinsic);
      videoEl.addEventListener('loadeddata', readIntrinsic);
      videoEl.addEventListener('canplay', readIntrinsic);

      intrinsicObserver = new ResizeObserver(readIntrinsic);
      intrinsicObserver.observe(videoEl);

      pollTimer = setInterval(readIntrinsic, 200);
      readIntrinsic();
    };

    const checkVideo = () => {
      const v = containerRef.current?.querySelector('video');
      if (v) setupVideo(v);
    };

    checkVideo();
    const mutObserver = new MutationObserver(checkVideo);
    mutObserver.observe(containerRef.current, { childList: true, subtree: true });

    return () => {
      if (videoEl) {
        videoEl.removeEventListener('resize', readIntrinsic);
        videoEl.removeEventListener('loadedmetadata', readIntrinsic);
        videoEl.removeEventListener('loadeddata', readIntrinsic);
        videoEl.removeEventListener('canplay', readIntrinsic);
      }
      intrinsicObserver?.disconnect();
      mutObserver.disconnect();
      if (pollTimer) clearInterval(pollTimer);
    };
  }, [hasTrack]);

  const stageSize = useMemo(() => {
    let renderWidth = parentSize.width;
    let renderHeight = parentSize.height;

    if (videoSize.width > 0 && videoSize.height > 0 && parentSize.width > 0 && parentSize.height > 0) {
      const videoAspect = videoSize.width / videoSize.height;
      const parentAspect = parentSize.width / parentSize.height;

      if (videoAspect > parentAspect) {
        renderWidth = parentSize.width;
        renderHeight = parentSize.width / videoAspect;
      } else {
        renderHeight = parentSize.height;
        renderWidth = parentSize.height * videoAspect;
      }
    }

    return { width: renderWidth, height: renderHeight };
  }, [parentSize, videoSize]);

  useEffect(() => {
    onStageSize?.(stageSize);
  }, [stageSize, onStageSize]);

  return (
    <div
      ref={containerRef}
      className="relative flex h-full w-full flex-1 flex-col items-center justify-center overflow-hidden bg-[#05070B] min-h-0 min-w-0"
    >
      {/* Floating presenter status pill */}
      {hasTrack && (
        <div className="pointer-events-auto absolute left-3 top-3 z-20 flex items-center gap-2 rounded-xl border border-white/15 bg-[#0B0E16]/85 px-3 py-1.5 text-xs text-white shadow-lg backdrop-blur-md">
          <Monitor className="h-3.5 w-3.5 text-sky-400 shrink-0" />
          <span className="max-w-[180px] truncate font-medium">{sharerName}</span>
          {isLocalSharer && onStopShare && (
            <Button
              type="button"
              variant="destructive"
              size="xs"
              onClick={onStopShare}
              className="ml-1 gap-1 bg-destructive/90 text-white hover:bg-destructive"
            >
              <MonitorOff className="h-3 w-3" />
              Stop
            </Button>
          )}
        </div>
      )}

      {hasTrack ? (
        <div
          ref={stageRef}
          className="relative screen-share-stage flex flex-shrink-0 items-center justify-center overflow-hidden rounded-lg"
          style={{
            width: stageSize.width > 0 ? `${stageSize.width}px` : '100%',
            height: stageSize.height > 0 ? `${stageSize.height}px` : '100%',
          }}
        >
          <VideoTrack
            trackRef={screenShareTrackRef}
            className="absolute inset-0 h-full w-full object-fill"
            style={{ objectFit: 'fill' }}
          />
          {children && (
            <div
              className="annotation-overlay"
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                overflow: 'hidden',
                pointerEvents: 'none',
              }}
            >
              {children}
            </div>
          )}
        </div>
      ) : (
        <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
          Screen share unavailable
        </div>
      )}
    </div>
  );
}
