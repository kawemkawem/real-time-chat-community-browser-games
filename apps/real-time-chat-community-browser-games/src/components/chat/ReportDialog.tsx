import { useState } from 'react';
import { reports } from '../../lib/api';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@project/components/ui/dialog';
import { Textarea } from '@project/components/ui/textarea';
import { Button } from '@project/components/ui/button';
import { toast } from 'sonner';
import { errMsg } from '../../lib/shared';

export default function ReportDialog({ targetId, messageContent, onClose }: { targetId?: string; messageContent?: string; onClose: () => void }) {
  const [reason, setReason] = useState('');
  const [busy, setBusy] = useState(false);
  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report to staff</DialogTitle>
          {messageContent && <DialogDescription className="line-clamp-3">"{messageContent}"</DialogDescription>}
        </DialogHeader>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What's wrong?" />
        <DialogFooter>
          <Button disabled={busy || !reason.trim()} onClick={async () => {
            setBusy(true);
            try { await reports({ action: 'submit', targetId, messageContent, reason }); toast.success('Report sent to staff'); onClose(); }
            catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
          }}>Send report</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
