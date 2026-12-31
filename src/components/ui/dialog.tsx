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
      className={cn('fixed inset-0 z-50 bg-[#070B14]/65 backdrop-blur-[2px]', className)}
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
          'paper-scroll fixed left-1/2 top-1/2 z-50 max-h-[90vh] w-[calc(100vw-24px)] max-w-lg -translate-x-1/2 -translate-y-1/2 overflow-y-auto rounded-md border border-[#D8CBB3] border-t-2 border-t-[#D4433A] bg-[#FAF5EB] p-5 text-[#231E26] shadow-[0_24px_60px_rgba(4,8,20,0.58)] focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
        {showClose && (
          <RadixDialog.Close
            className="absolute right-3.5 top-3.5 cursor-pointer rounded-md p-1.5 text-[#6F655E] transition hover:bg-[#EAE0CE] hover:text-[#231E26] focus:outline-none focus:ring-1 focus:ring-[#C6933E]/40"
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
      <Backdrop className="bg-[#070B14]/45" />
      <RadixDialog.Content
        data-radix-sheet-content=""
        className={cn(
          'fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-[#D8CBB3] bg-[#FAF5EB] p-5 text-[#231E26] shadow-[0_0_48px_rgba(4,8,20,0.52)] focus:outline-none',
          className
        )}
        {...props}
      >
        {children}
        <RadixDialog.Close
          className="absolute right-3.5 top-3.5 cursor-pointer rounded-md p-1.5 text-[#6F655E] transition hover:bg-[#EAE0CE] hover:text-[#231E26] focus:outline-none focus:ring-1 focus:ring-[#C6933E]/40"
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
    <div className="mb-3.5 flex flex-col gap-0.5 pr-8">
      <RadixDialog.Title className="font-serif text-lg font-semibold tracking-wide text-[#231E26]">
        {title}
      </RadixDialog.Title>
      {description && (
        <RadixDialog.Description className="text-xs leading-relaxed text-[#6F655E]">
          {description}
        </RadixDialog.Description>
      )}
    </div>
  );
}
