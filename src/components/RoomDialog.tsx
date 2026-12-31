import { useEffect, useState } from 'react';
import { Copy, Radio, RefreshCw } from 'lucide-react';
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
  onToggleCompanions,
}: RoomDialogProps) {
  const [draftRoom, setDraftRoom] = useState(roomId);

  useEffect(() => {
    if (open) setDraftRoom(roomId);
  }, [open, roomId]);

  const statusLabel =
    syncStatus === 'live'
      ? `已连接 ${brokerName}（全服实时）`
      : syncStatus === 'connecting'
        ? `正在连接 ${brokerName}…`
        : '公共节点暂不可达，已切至本地同步';

  return (
    <ModalRoot open={open} onOpenChange={onOpenChange}>
      <ModalPanel className="max-w-md">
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
            当前房间「{roomId}」在线 {onlineCount} 人，烟花、霄灯与气泡会实时同步。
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

        <div className="mb-4 flex gap-2">
          <Button type="button" variant="primary" onClick={onCopyInvite} className="flex-1 font-medium">
            <Copy className="h-3.5 w-3.5" />
            <span>复制邀请链接</span>
          </Button>
          <Button type="button" variant="secondary" onClick={onReconnect}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>重连</span>
          </Button>
        </div>

        <div className="flex items-center justify-between border-t border-[#E4D9C5] pt-3.5 text-xs text-[#3A3230]">
          <span>人数较少时显示节日氛围同伴</span>
          <ToggleSwitch checked={companionsEnabled} onCheckedChange={onToggleCompanions} />
        </div>
      </ModalPanel>
    </ModalRoot>
  );
}
