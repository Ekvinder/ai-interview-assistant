import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { Participant } from 'livekit-client';
import {
  Layers,
  X,
  Plus,
  Trash2,
  Edit2,
  Play,
  Square,
  Loader2,
  UserPlus,
  UserMinus,
  RefreshCw,
  Search,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { StatusBadge } from '@/components/shared/StatusBadge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { meetingClientService } from '@/services/client/meeting.service';
import { IBreakoutRoom } from '@/types';
import { toast } from 'sonner';

export interface BreakoutRoomsPanelProps {
  meetingId: string;
  participants: Participant[];
  onClose: () => void;
}

export default function BreakoutRoomsPanel({
  meetingId,
  participants,
  onClose,
}: BreakoutRoomsPanelProps) {
  const [rooms, setRooms] = useState<IBreakoutRoom[]>([]);
  const [isActive, setIsActive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [participantSearchQuery, setParticipantSearchQuery] = useState('');

  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newRoomName, setNewRoomName] = useState('');

  const [roomToDelete, setRoomToDelete] = useState<string | null>(null);

  const fetchRooms = useCallback(
    async (showToast = false) => {
      try {
        setLoading(true);
        const data = await meetingClientService.getBreakoutRooms(meetingId);
        setRooms(data.breakoutRooms);
        setIsActive(data.breakoutRoomsActive);
        if (showToast) toast.success('Rooms refreshed');
      } catch (err) {
        toast.error('Failed to load breakout rooms: ' + (err as Error).message);
      } finally {
        setLoading(false);
      }
    },
    [meetingId]
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const data = await meetingClientService.getBreakoutRooms(meetingId);
        if (!cancelled) {
          setRooms(data.breakoutRooms);
          setIsActive(data.breakoutRoomsActive);
        }
      } catch (err) {
        if (!cancelled) {
          toast.error('Failed to load breakout rooms: ' + (err as Error).message);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [meetingId]);

  const assignedParticipantIds = useMemo(() => {
    const ids = new Set<string>();
    rooms.forEach((r) =>
      r.participants.forEach((p) => {
        const id = typeof p === 'string' ? p : p.toString();
        ids.add(id);
      })
    );
    return ids;
  }, [rooms]);

  const unassignedParticipants = useMemo(() => {
    return participants.filter((p) => !assignedParticipantIds.has(p.identity));
  }, [participants, assignedParticipantIds]);

  const filteredRooms = useMemo(() => {
    if (!searchQuery.trim()) return rooms;
    return rooms.filter((r) => r.name.toLowerCase().includes(searchQuery.toLowerCase()));
  }, [rooms, searchQuery]);

  const filteredUnassignedParticipants = useMemo(() => {
    if (!participantSearchQuery.trim()) return unassignedParticipants;
    return unassignedParticipants.filter((p) => {
      const name = p.name || p.identity;
      return name.toLowerCase().includes(participantSearchQuery.toLowerCase());
    });
  }, [unassignedParticipants, participantSearchQuery]);

  const handleAddRoom = async () => {
    if (!newRoomName.trim()) {
      toast.error('Room name cannot be empty');
      return;
    }
    setIsUpdating(true);
    try {
      const newRoom = { id: `room-${Date.now()}`, name: newRoomName.trim() };
      const updatedRoomsConfig = [...rooms, newRoom].map((r) => ({ id: r.id, name: r.name }));
      const newRoomsList = await meetingClientService.createBreakoutRooms(meetingId, updatedRoomsConfig);
      setRooms(newRoomsList);
      setIsActive(false);
      setIsCreateModalOpen(false);
      setNewRoomName('');
      toast.success('Room created successfully');
    } catch (err) {
      toast.error('Failed to create room: ' + (err as Error).message);
    } finally {
      setIsUpdating(false);
    }
  };

  const confirmDeleteRoom = (roomId: string) => {
    if (isActive && rooms.length === 1) {
      toast.error('Cannot delete the last room while breakout is active.');
      return;
    }
    setRoomToDelete(roomId);
  };

  const handleDeleteRoom = async () => {
    if (!roomToDelete) return;
    setIsUpdating(true);
    try {
      const updatedRoomsConfig = rooms
        .filter((r) => r.id !== roomToDelete)
        .map((r) => ({ id: r.id, name: r.name }));
      const newRoomsList = await meetingClientService.createBreakoutRooms(meetingId, updatedRoomsConfig);
      setRooms(newRoomsList);
      setIsActive(false);
      toast.success('Room deleted');
    } catch (err) {
      toast.error('Failed to delete room: ' + (err as Error).message);
    } finally {
      setIsUpdating(false);
      setRoomToDelete(null);
    }
  };

  const handleRenameSubmit = async (roomId: string) => {
    if (!editName.trim()) {
      setEditingRoomId(null);
      return;
    }
    setIsUpdating(true);
    try {
      const updatedRoomsConfig = rooms.map((r) =>
        r.id === roomId ? { id: r.id, name: editName.trim() } : { id: r.id, name: r.name }
      );
      const newRoomsList = await meetingClientService.createBreakoutRooms(meetingId, updatedRoomsConfig);
      setRooms(newRoomsList);
      setIsActive(false);
      toast.success('Room renamed');
    } catch (err) {
      toast.error('Failed to rename room: ' + (err as Error).message);
    } finally {
      setEditingRoomId(null);
      setIsUpdating(false);
    }
  };

  const handleAssign = async (roomId: string, participantIdentity: string) => {
    setIsUpdating(true);
    try {
      const newRoomsList = await meetingClientService.assignToBreakoutRoom(
        meetingId,
        roomId,
        participantIdentity
      );
      setRooms(newRoomsList);
      toast.success('Participant assigned');
    } catch (err) {
      toast.error('Failed to assign participant: ' + (err as Error).message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemoveParticipant = async (participantIdentity: string) => {
    setIsUpdating(true);
    try {
      const newRoomsList = await meetingClientService.assignToBreakoutRoom(
        meetingId,
        'main',
        participantIdentity
      );
      setRooms(newRoomsList);
      toast.success('Participant returned to main list');
    } catch (err) {
      toast.error('Failed to remove participant: ' + (err as Error).message);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleToggleStatus = async () => {
    if (rooms.length === 0 && !isActive) {
      toast.error('Create a room first.');
      return;
    }
    setIsUpdating(true);
    try {
      const result = await meetingClientService.updateBreakoutRoomsStatus(meetingId, !isActive);
      setIsActive(result.active);
      toast.success(result.active ? 'Breakout rooms started' : 'Breakout rooms closed');
    } catch (err) {
      toast.error('Failed to change breakout status: ' + (err as Error).message);
    } finally {
      setIsUpdating(false);
    }
  };

  const getParticipantName = (identity: string) => {
    const p = participants.find((item) => item.identity === identity);
    if (!p) return identity;
    return p.name?.trim() || identity;
  };

  const makeInitials = (name: string) => name.substring(0, 2).toUpperCase();

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex h-full w-full shrink-0 flex-col border-l border-border bg-card/95 backdrop-blur-md sm:static sm:z-auto sm:w-84 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border bg-muted/20 px-4 py-3 shrink-0">
        <div className="flex items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <span className="text-sm font-semibold text-foreground">Breakout Rooms</span>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={() => fetchRooms(true)}
            disabled={loading || isUpdating}
            title="Refresh list"
            aria-label="Refresh breakout rooms"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          </Button>
          <Button
            variant="ghost"
            size="icon-sm"
            onClick={onClose}
            aria-label="Close breakout rooms panel"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {loading && !rooms.length ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-primary" />
          <span className="text-xs">Loading rooms…</span>
        </div>
      ) : (
        <div className="relative flex flex-1 flex-col overflow-y-auto">
          {/* Create Room Modal Overlay */}
          {isCreateModalOpen && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm space-y-4 rounded-xl border border-border bg-card p-4 shadow-xl">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-foreground">Create Breakout Room</h3>
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-foreground">Room Name</label>
                  <Input
                    autoFocus
                    placeholder="e.g. Brainstorming Group"
                    value={newRoomName}
                    onChange={(e) => setNewRoomName(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' && handleAddRoom()}
                    className="h-9 bg-background/60"
                  />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setIsCreateModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleAddRoom}
                    disabled={isUpdating || !newRoomName.trim()}
                  >
                    Create
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Delete Confirmation Overlay */}
          {roomToDelete && (
            <div className="absolute inset-0 z-40 flex items-center justify-center bg-background/85 p-4 backdrop-blur-sm">
              <div className="w-full max-w-sm space-y-4 rounded-xl border border-destructive/30 bg-card p-4 shadow-xl">
                <h3 className="text-sm font-semibold text-destructive">Delete Room?</h3>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Participants assigned to this room will return to the unassigned list.
                </p>
                <div className="flex justify-end gap-2">
                  <Button variant="ghost" size="sm" onClick={() => setRoomToDelete(null)}>
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    onClick={handleDeleteRoom}
                    disabled={isUpdating}
                  >
                    Delete
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* Status Controls */}
          <div className="shrink-0 space-y-3 border-b border-border p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">Session Status</span>
              <StatusBadge
                status={isActive ? 'active' : 'waiting'}
                label={isActive ? 'Active' : 'Not Started'}
              />
            </div>

            <Button
              className={`w-full gap-2 ${
                isActive
                  ? 'bg-destructive text-white hover:bg-destructive/90'
                  : 'bg-emerald-600 text-white hover:bg-emerald-700'
              }`}
              onClick={handleToggleStatus}
              disabled={isUpdating || (rooms.length === 0 && !isActive)}
            >
              {isUpdating ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : isActive ? (
                <Square className="h-4 w-4" />
              ) : (
                <Play className="h-4 w-4" />
              )}
              {isActive ? 'Close Breakout Rooms' : 'Start Breakout Rooms'}
            </Button>
          </div>

          {/* Rooms List */}
          <div className="space-y-3 p-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Rooms ({filteredRooms.length})
              </h3>
              <Button
                variant="outline"
                size="xs"
                onClick={() => {
                  setNewRoomName(`Room ${rooms.length + 1}`);
                  setIsCreateModalOpen(true);
                }}
                disabled={isActive || isUpdating}
                className="gap-1"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Room
              </Button>
            </div>

            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search rooms…"
                className="h-8 bg-background/60 pl-8 text-xs"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>

            {filteredRooms.length === 0 ? (
              <p className="py-5 text-center text-xs text-muted-foreground">
                {rooms.length === 0 ? 'Create a room to begin assigning participants.' : 'No matching rooms.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {filteredRooms.map((room) => (
                  <div
                    key={room.id}
                    className="overflow-hidden rounded-xl border border-border/80 bg-background/50"
                  >
                    <div className="flex items-center justify-between border-b border-border/60 bg-muted/30 px-3 py-2">
                      {editingRoomId === room.id ? (
                        <Input
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          onKeyDown={(e) => e.key === 'Enter' && handleRenameSubmit(room.id)}
                          onBlur={() => handleRenameSubmit(room.id)}
                          autoFocus
                          className="h-7 bg-background text-xs py-1"
                        />
                      ) : (
                        <div className="flex items-center gap-2 min-w-0 flex-1">
                          <span className="truncate text-xs font-semibold text-foreground">
                            {room.name}
                          </span>
                          <span className="rounded-full bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground tabular-nums">
                            {room.participants.length}
                          </span>
                        </div>
                      )}

                      <div className="ml-2 flex items-center gap-1 shrink-0">
                        {!isActive && editingRoomId !== room.id && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingRoomId(room.id);
                              setEditName(room.name);
                            }}
                            className="rounded p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                            disabled={isUpdating}
                            title="Rename room"
                          >
                            <Edit2 className="h-3 w-3" />
                          </button>
                        )}
                        {!isActive && (
                          <button
                            type="button"
                            onClick={() => confirmDeleteRoom(room.id)}
                            className="rounded p-1 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
                            disabled={isUpdating}
                            title="Delete room"
                          >
                            <Trash2 className="h-3 w-3" />
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1 p-2">
                      {room.participants.length === 0 ? (
                        <p className="px-1 py-1 text-[11px] italic text-muted-foreground">Empty</p>
                      ) : (
                        room.participants.map((pid) => {
                          const identity = pid.toString();
                          const pName = getParticipantName(identity);
                          return (
                            <div
                              key={identity}
                              className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1 hover:bg-muted/50"
                            >
                              <div className="flex items-center gap-2 truncate">
                                <Avatar className="h-5 w-5 shrink-0 border border-border">
                                  <AvatarFallback className="bg-primary/15 text-[9px] font-semibold text-primary">
                                    {makeInitials(pName)}
                                  </AvatarFallback>
                                </Avatar>
                                <span className="truncate text-xs text-foreground">{pName}</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => handleRemoveParticipant(identity)}
                                disabled={isUpdating}
                                className="rounded p-0.5 text-muted-foreground opacity-70 transition-opacity hover:text-destructive group-hover:opacity-100"
                                title="Return to main room"
                              >
                                <UserMinus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          );
                        })
                      )}

                      {unassignedParticipants.length > 0 && (
                        <DropdownMenu>
                          <DropdownMenuTrigger className="mt-1 flex h-7 w-full items-center justify-start rounded-lg px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground">
                            <UserPlus className="mr-1.5 h-3.5 w-3.5 text-primary" />
                            Assign participant…
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="start" className="w-52">
                            {unassignedParticipants.map((up) => (
                              <DropdownMenuItem
                                key={up.identity}
                                onClick={() => handleAssign(room.id, up.identity)}
                                disabled={isUpdating}
                              >
                                {up.name || up.identity}
                              </DropdownMenuItem>
                            ))}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Unassigned Participants */}
          <div className="mt-auto shrink-0 border-t border-border bg-background/50 p-4">
            <h3 className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
              Unassigned ({filteredUnassignedParticipants.length})
            </h3>

            <div className="relative mb-2.5">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Search participants…"
                className="h-8 bg-background/60 pl-8 text-xs"
                value={participantSearchQuery}
                onChange={(e) => setParticipantSearchQuery(e.target.value)}
              />
            </div>

            {filteredUnassignedParticipants.length === 0 ? (
              <p className="text-xs text-muted-foreground">No unassigned participants.</p>
            ) : (
              <div className="max-h-32 space-y-1 overflow-y-auto">
                {filteredUnassignedParticipants.map((up) => (
                  <div
                    key={up.identity}
                    className="flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/40"
                  >
                    <Avatar className="h-6 w-6 shrink-0 border border-border">
                      <AvatarFallback className="bg-primary/15 text-[10px] font-semibold text-primary">
                        {makeInitials(up.name || up.identity)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="truncate text-xs text-foreground">
                      {up.name || up.identity}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
