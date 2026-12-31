import { useEffect, useState } from 'react';
import { Copy, LogIn, LogOut, Radio, RefreshCw } from 'lucide-react';
import type { SyncStatus } from '@/lib/realtime';
import { Button } from './ui/button';
import { ModalHead, ModalPanel, ModalRoot } from './ui/dialog';
import { FieldInput } from './ui/input';
import { ToggleSwitch } from './ui/switch';

interface RoomDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  roomId: string;
  syncStatus: SyncStatus;
  brokerName: string;
  onlineCount: number;
  companionsEnabled: boolean;
  onSwitchRoom: (nextRoom: string) => void;
  onCopyInvite: () => void;
  onReconnect: () => void;
  onLeaveRoom: () => void;
  onRejoinRoom: () => void;
  onToggleCompanions: (enabled: boolean) => void;
}

export function RoomDialog({
  open,
  onOpenChange,
  roomId,
  syncStatus,
  brokerName,
  onlineCount,
  companionsEnabled,
  onSwitchRoom,
  onCopyInvite,
  onReconnect,
  onLeaveRoom,
  onRejoinRoom,
  onToggleCompanions,
}: RoomDialogProps) {
  const [draftRoom, setDraftRoom] = useState(roomId);

  useEffect(() => {
    if (open) setDraftRoom(roomId);
  }, [open, roomId]);

  const isLeft = syncStatus === 'left';

  const statusLabel =
    syncStatus === 'live'
      ? `已连接 ${brokerName}（全服实时）`
      : syncStatus === 'connecting'
        ? `正在连接 ${brokerName}…`
        : isLeft
          ? '已退出当前房间（关闭网页或 10 分钟无操作会自动退出）'
          : '公共节点暂不可达，已切至本地同步';

  return (
    <ModalRoot open={open} onOpenChange={onOpenChange}>
      <ModalPanel className="max-w-md" onOpenAutoFocus={(e) => e.preventDefault()}>
        <ModalHead title="联机广场与房间" />

        <div className="mb-4 border-b border-[#E4D9C5] pb-3.5 text-xs">
          <div className="mb-1 flex items-center gap-2 font-medium text-[#231E26]">
            <Radio
              className={
                syncStatus === 'live'
                  ? 'h-3.5 w-3.5 text-emerald-600'
                  : syncStatus === 'connecting'
                    ? 'h-3.5 w-3.5 text-amber-600'
                    : 'h-3.5 w-3.5 text-[#9E938B]'
              }
            />
            <span>{statusLabel}</span>
          </div>
          <p className="leading-relaxed text-[#6F655E]">
            {isLeft
              ? `你已离开房间「${roomId}」，当前仅在本地放烟花；随时可点击下方按钮重新加入。`
              : `当前房间「${roomId}」在线 ${onlineCount} 人，烟花、霄灯与气泡会实时同步。`}
          </p>
        </div>

        <div className="mb-3.5 flex flex-col gap-1.5">
          <label htmlFor="room-id-input" className="text-xs font-medium text-[#3A3230]">
            房间暗号（字母 / 数字 / 下划线）
          </label>
          <div className="flex gap-2">
            <FieldInput
              id="room-id-input"
              maxLength={24}
              value={draftRoom}
              onChange={(e) => setDraftRoom(e.target.value)}
              placeholder="global-2027"
            />
            <Button type="button" variant="secondary" onClick={() => onSwitchRoom(draftRoom)}>
              切换
            </Button>
          </div>
        </div>

        <div className="mb-3 flex flex-wrap gap-2">
          {isLeft ? (
            <Button
              id="rejoin-room-btn"
              type="button"
              variant="primary"
              onClick={onRejoinRoom}
              className="flex-1 font-medium"
            >
              <LogIn className="h-3.5 w-3.5" />
              <span>重新加入房间</span>
            </Button>
          ) : (
            <Button type="button" variant="primary" onClick={onCopyInvite} className="flex-1 font-medium">
              <Copy className="h-3.5 w-3.5" />
              <span>复制邀请链接</span>
            </Button>
          )}
          {isLeft ? (
            <Button type="button" variant="secondary" onClick={onCopyInvite}>
              <Copy className="h-3.5 w-3.5" />
              <span>邀请链接</span>
            </Button>
          ) : (
            <>
              <Button type="button" variant="secondary" onClick={onReconnect}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>重连</span>
              </Button>
              <Button id="leave-room-btn" type="button" variant="secondary" onClick={onLeaveRoom}>
                <LogOut className="h-3.5 w-3.5" />
                <span>退出房间</span>
              </Button>
            </>
          )}
        </div>

        <div className="border-t border-[#E4D9C5] pt-3.5">
          <div className="flex items-center justify-between text-xs text-[#3A3230]">
            <span>人数较少时显示节日氛围同伴</span>
            <ToggleSwitch checked={companionsEnabled} onCheckedChange={onToggleCompanions} />
          </div>
          <p className="mt-2.5 text-[11px] leading-snug text-[#8C8077]">
            关闭网页或 10 分钟未操作将自动退出房间。
          </p>
        </div>
      </ModalPanel>
    </ModalRoot>
  );
}
