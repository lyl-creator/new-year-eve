import { Download, RefreshCw } from 'lucide-react';
import { Button } from './ui/button';
import { ModalHead, ModalPanel, ModalRoot } from './ui/dialog';

interface PostcardDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  previewUrl: string;
  nickname: string;
  onRefresh: () => void;
}

export function PostcardDialog({
  open,
  onOpenChange,
  previewUrl,
  nickname,
  onRefresh,
}: PostcardDialogProps) {
  const handleDownload = () => {
    if (!previewUrl) return;
    const a = document.createElement('a');
    a.href = previewUrl;
    a.download = `2027-postcard-${nickname || 'traveler'}.png`;
    a.click();
  };

  return (
    <ModalRoot open={open} onOpenChange={onOpenChange}>
      <ModalPanel className="max-w-3xl">
        <ModalHead
          title="跨年留念明信片"
          description="定格此刻夜空烟花与像素小人，保存为 1080×640 纪念图。"
        />

        <div className="mb-4 overflow-hidden rounded-sm border border-[#D8CBB3] bg-[#0B1120] p-1">
          {previewUrl && (
            <img
              id="postcard-preview-img"
              src={previewUrl}
              alt="2027 跨年纪念明信片预览"
              className="block h-auto w-full rounded-sm"
            />
          )}
        </div>

        <div className="flex items-center justify-end gap-2">
          <Button id="refresh-postcard-btn" type="button" variant="secondary" onClick={onRefresh}>
            <RefreshCw className="h-3.5 w-3.5" />
            <span>重新捕捉夜空</span>
          </Button>
          <Button id="download-postcard-btn" type="button" variant="primary" onClick={handleDownload} className="font-semibold">
            <Download className="h-3.5 w-3.5" />
            <span>下载 PNG</span>
          </Button>
        </div>
      </ModalPanel>
    </ModalRoot>
  );
}
