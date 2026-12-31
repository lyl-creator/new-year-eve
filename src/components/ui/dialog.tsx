import * as React from 'react';
import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

export const ModalRoot = RadixDialog.Root;
export const ModalTrigger = RadixDialog.Trigger;
export const ModalClose = RadixDialog.Close;

function Backdrop({ className }: { className?: string }) {
  return (
    <RadixDialog.Overlay
      data-radix-overlay=""
      className={cn('fixed inset-0 z-50 bg-black/68 backdrop-blur-[3px]', className)}
    />
  );
}

export function ModalPanel({
  className,
  children,
  showClose = true,
  ...props
}: React.ComponentPropsWithoutRef<typeof RadixDialog.Content> & { showClose?: boolean }) {
  return (
    <RadixDialog.Portal>
      <Backdrop />
      <RadixDialog.Content
        data-radix-dialog-content=""
        className={cn(
          'fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-xl border border-white/10 bg-zinc-950/95 p-5 shadow-2xl dark-scroll focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
        {showClose && (
          <RadixDialog.Close
            className="absolute right-4 top-4 cursor-pointer rounded-md p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-white/25"
            aria-label="关闭窗口"
          >
            <X className="h-4 w-4" />
          </RadixDialog.Close>
        )}
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

export function DrawerPanel({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof RadixDialog.Content>) {
  return (
    <RadixDialog.Portal>
      <Backdrop className="bg-black/50" />
      <RadixDialog.Content
        data-radix-sheet-content=""
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-zinc-950/96 p-5 shadow-2xl focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
        <RadixDialog.Close
          className="absolute right-4 top-4 cursor-pointer rounded-md p-1.5 text-zinc-400 transition hover:bg-white/10 hover:text-zinc-100 focus:outline-none focus:ring-1 focus:ring-white/25"
          aria-label="关闭抽屉"
        >
          <X className="h-4 w-4" />
        </RadixDialog.Close>
      </RadixDialog.Content>
    </RadixDialog.Portal>
  );
}

export function ModalHead({ title, description }: { title: string; description?: string }) {
  return (
    <div className="mb-4 flex flex-col gap-1 pr-8">
      <RadixDialog.Title className="text-lg font-semibold tracking-tight text-zinc-50">
        {title}
      </RadixDialog.Title>
      {description && (
        <RadixDialog.Description className="text-xs leading-relaxed text-zinc-400">
          {description}
        </RadixDialog.Description>
      )}
    </div>
  );
}
