'use client';

/**
 * WhiteboardCanvas
 *
 * Renders the Excalidraw editor and bridges it to the parent's sync bindings.
 */

import { useEffect, useRef } from 'react';
import dynamic from 'next/dynamic';
import '@excalidraw/excalidraw/index.css';
import type { WhiteboardCanvasProps } from '@/types/whiteboard';

const Excalidraw = dynamic(
  () => import('@excalidraw/excalidraw').then((mod) => mod.Excalidraw),
  {
    ssr: false,
    loading: () => (
      <div
        className="flex h-full w-full items-center justify-center"
        style={{ backgroundColor: 'transparent' }}
      >
        <div className="flex flex-col items-center gap-3 text-muted-foreground">
          <svg className="h-7 w-7 animate-spin text-primary" viewBox="0 0 24 24" fill="none">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8H4z" />
          </svg>
          <span className="text-xs">Loading whiteboard…</span>
        </div>
      </div>
    ),
  }
);

export default function WhiteboardCanvas({
  readOnly,
  localIdentity: _localIdentity,
  annotationMode = false,
  excalidrawApiRef,
  onLocalChange,
  onStageSize,
}: WhiteboardCanvasProps) {
  void _localIdentity;
  const wrapperRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const bgTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (bgTimerRef.current !== null) {
        clearTimeout(bgTimerRef.current);
        bgTimerRef.current = null;
      }
      excalidrawApiRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const api = excalidrawApiRef.current;
    if (!api) return;
    api.updateScene({
      appState: {
        viewBackgroundColor: annotationMode ? 'transparent' : '#0F131D',
      } as Parameters<typeof api.updateScene>[0]['appState'],
      captureUpdate: 'NEVER',
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [annotationMode]);

  useEffect(() => {
    if (!wrapperRef.current) return;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry && onStageSize) {
        onStageSize({
          width: entry.contentRect.width,
          height: entry.contentRect.height,
        });
      }
    });
    observer.observe(wrapperRef.current);
    return () => observer.disconnect();
  }, [onStageSize]);

  return (
    <div
      ref={wrapperRef}
      style={
        annotationMode
          ? {
              position: 'absolute',
              inset: 0,
              background: 'transparent',
              colorScheme: 'dark',
            }
          : undefined
      }
      className={annotationMode ? undefined : 'h-full w-full'}
    >
      {annotationMode && (
        <style>{`
          .excalidraw .zoom-actions,
          .excalidraw .help-icon {
            display: none !important;
          }
        `}</style>
      )}
      <Excalidraw
        UIOptions={{
          canvasActions: {
            changeViewBackgroundColor: false,
            clearCanvas: false,
            export: false,
            loadScene: false,
            saveToActiveFile: false,
            toggleTheme: false,
          },
        }}
        excalidrawAPI={(instance) => {
          excalidrawApiRef.current = instance;
          if (bgTimerRef.current !== null) {
            clearTimeout(bgTimerRef.current);
          }
          bgTimerRef.current = setTimeout(() => {
            bgTimerRef.current = null;
            if (!mountedRef.current) return;
            instance.updateScene({
              appState: {
                viewBackgroundColor: annotationMode ? 'transparent' : '#0F131D',
              } as Parameters<typeof instance.updateScene>[0]['appState'],
              captureUpdate: 'NEVER',
            });
          }, 0);
        }}
        viewModeEnabled={readOnly}
        theme="dark"
        initialData={
          annotationMode
            ? {
                appState: {
                  viewBackgroundColor: 'transparent',
                  scrollX: 0,
                  scrollY: 0,
                  zoom: { value: 1 as number & { _brand: 'normalizedZoom' } },
                },
              }
            : undefined
        }
        onChange={(elements, appState, files) => {
          if (appState.isLoading) return;

          if (annotationMode) {
            const needsReset =
              appState.scrollX !== 0 ||
              appState.scrollY !== 0 ||
              appState.zoom.value !== 1;
            if (needsReset) {
              excalidrawApiRef.current?.updateScene({
                appState: {
                  scrollX: 0,
                  scrollY: 0,
                  zoom: { value: 1 as number & { _brand: 'normalizedZoom' } },
                } as Parameters<typeof excalidrawApiRef.current.updateScene>[0]['appState'],
                captureUpdate: 'NEVER',
              });
            }
          }

          if (readOnly) return;
          onLocalChange({ elements, appState, files });
        }}
      />
    </div>
  );
}
