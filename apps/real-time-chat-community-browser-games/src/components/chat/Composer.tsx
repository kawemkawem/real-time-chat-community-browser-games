import { useRef, useState } from 'react';
import { ImagePlus, Send, X, Loader2 } from 'lucide-react';
import { useUpload } from 'zitejs/upload';
import { sendMessage } from '../../lib/api';
import { toast } from 'sonner';
import { errMsg } from '../../lib/shared';

export default function Composer({ channelId, dmWith, groupId, placeholder, refresh, onSend, replyTo, clearReply }: {
  channelId?: string; dmWith?: string; groupId?: string; placeholder: string; refresh: () => void;
  onSend: (m: { content: string; imageUrl?: string; replyToId?: string }) => void;
  replyTo: { id: string; name: string; text: string } | null; clearReply: () => void;
}) {
  const [text, setText] = useState('');
  const [image, setImage] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const { upload, isUploading } = useUpload();
  const fileRef = useRef<HTMLInputElement>(null);

  const send = async () => {
    if ((!text.trim() && !image) || sending) return;
    const content = text;
    setText('');
    if (!content.trim().startsWith('/')) {
      // Regular messages show instantly and deliver in the background
      onSend({ content: content.trim(), imageUrl: image || undefined, replyToId: replyTo?.id });
      setImage(null);
      clearReply();
      return;
    }
    setSending(true);
    try {
      await sendMessage({ channelId: groupId ? undefined : channelId, dmWith, groupId, content, imageUrl: image || undefined, replyToId: replyTo?.id });
      setImage(null);
      clearReply();
      refresh();
    } catch (e) {
      setText(content);
      toast.error(errMsg(e));
    } finally { setSending(false); }
  };

  const pick = async (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast.error('Only images can be sent');
    try { setImage((await upload(f)).url); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="border-t bg-background/60 p-3 backdrop-blur">
      {replyTo && (
        <div className="mb-2 flex items-center gap-2 rounded-lg bg-secondary/60 px-3 py-1.5 text-xs">
          <span className="text-muted-foreground">Replying to</span><b>@{replyTo.name}</b><span className="truncate text-muted-foreground">{replyTo.text}</span>
          <button onClick={clearReply} className="ml-auto"><X className="h-3 w-3" /></button>
        </div>
      )}
      {image && (
        <div className="relative mb-2 inline-block">
          <img src={image} alt="" className="h-24 rounded-lg border" />
          <button onClick={() => setImage(null)} className="absolute -right-2 -top-2 rounded-full bg-destructive p-0.5"><X className="h-3 w-3" /></button>
        </div>
      )}
      <div className="flex items-end gap-2 rounded-2xl border bg-card px-3 py-2 focus-within:ring-2 focus-within:ring-ring/40">
        <button onClick={() => fileRef.current?.click()} disabled={isUploading} className="pb-1 text-muted-foreground hover:text-primary">
          {isUploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <ImagePlus className="h-5 w-5" />}
        </button>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
        <textarea
          rows={1}
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
          onPaste={(e) => { const f = e.clipboardData.files?.[0]; if (f) pick(f); }}
          placeholder={placeholder}
          className="max-h-40 flex-1 resize-none bg-transparent py-1 text-[15px] outline-none placeholder:text-muted-foreground"
        />
        <button onClick={send} disabled={sending} className="rounded-xl bg-primary p-2 text-primary-foreground disabled:opacity-50"><Send className="h-4 w-4" /></button>
      </div>
    </div>
  );
}
