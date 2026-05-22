'use client';

import { useCallback, useEffect, useState } from 'react';
import { MessageSquare, CheckCircle2, HelpCircle, ExternalLink } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { fetchTelegramBotInfo, fetchWalletProfile, linkTelegramChat } from '@/lib/api';

interface TelegramLinkCardProps {
  walletAddress: string;
}

export function TelegramLinkCard({ walletAddress }: TelegramLinkCardProps) {
  const [chatId, setChatId] = useState('');
  const [linkedChatId, setLinkedChatId] = useState<string | null>(null);
  const [botUsername, setBotUsername] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [profile, botInfo] = await Promise.all([
        fetchWalletProfile(walletAddress),
        fetchTelegramBotInfo(),
      ]);
      if (profile?.telegramChatId) {
        setLinkedChatId(profile.telegramChatId);
        setChatId(profile.telegramChatId);
      }
      if (botInfo.username) setBotUsername(botInfo.username);
    } catch {
      setError('Could not load Telegram link status.');
    } finally {
      setLoading(false);
    }
  }, [walletAddress]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const handleSave = async () => {
    const trimmed = chatId.trim();
    if (!trimmed) {
      setError('Enter your Telegram chat ID.');
      return;
    }
    if (!/^-?\d+$/.test(trimmed)) {
      setError('Chat ID must be a numeric value (e.g. 123456789).');
      return;
    }

    setSaving(true);
    setError(null);
    setSuccess(false);
    try {
      await linkTelegramChat(walletAddress, trimmed);
      setLinkedChatId(trimmed);
      setSuccess(true);
    } catch {
      setError('Failed to save Telegram link. Is the backend running?');
    } finally {
      setSaving(false);
    }
  };

  const botUrl = botUsername ? `https://t.me/${botUsername}` : null;

  return (
    <Card>
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="h-4 w-4 text-accent" />
          <h2 className="font-semibold">Telegram Alerts</h2>
        </div>
        {linkedChatId && (
          <Badge variant="success" className="gap-1">
            <CheckCircle2 className="h-3 w-3" />
            Linked
          </Badge>
        )}
      </div>

      <p className="mb-4 text-xs text-muted leading-relaxed">
        Link Telegram to get notified when your wallet connects and when FRX intercepts risky transactions.
      </p>

      {botUrl && (
        <a
          href={botUrl}
          target="_blank"
          rel="noreferrer"
          className="mb-4 flex items-center justify-center gap-2 rounded-xl border border-accent/30 bg-accent/10 px-4 py-2.5 text-sm font-medium text-accent hover:bg-accent/15"
        >
          Open FRX bot in Telegram
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      )}

      <label className="mb-2 block text-xs font-medium text-muted" htmlFor="telegram-chat-id">
        Telegram Chat ID
      </label>
      <input
        id="telegram-chat-id"
        type="text"
        inputMode="numeric"
        placeholder="e.g. 123456789"
        value={chatId}
        onChange={(e) => {
          setChatId(e.target.value);
          setSuccess(false);
          setError(null);
        }}
        disabled={loading || saving}
        className="mb-3 w-full rounded-xl border border-border bg-surface-0/60 px-4 py-2.5 font-mono text-sm text-foreground placeholder:text-muted/50 focus:border-accent/50 focus:outline-none focus:ring-1 focus:ring-accent/30 disabled:opacity-50"
      />

      <Button
        type="button"
        onClick={handleSave}
        disabled={loading || saving}
        className="w-full"
        variant={linkedChatId ? 'secondary' : 'primary'}
      >
        {saving ? 'Saving...' : linkedChatId ? 'Update Chat ID' : 'Link Telegram'}
      </Button>

      {success && (
        <p className="mt-3 text-xs text-success">
          Telegram linked. Check your Telegram app for a confirmation message.
        </p>
      )}
      {error && <p className="mt-3 text-xs text-danger">{error}</p>}

      <details className="mt-4 group">
        <summary className="flex cursor-pointer list-none items-center gap-1.5 text-xs text-muted hover:text-foreground">
          <HelpCircle className="h-3.5 w-3.5" />
          How to find your chat ID
        </summary>
        <ol className="mt-2 space-y-1.5 pl-4 text-xs text-muted list-decimal">
          <li>
            {botUrl ? (
              <>
                Open{' '}
                <a href={botUrl} target="_blank" rel="noreferrer" className="text-accent underline">
                  @{botUsername}
                </a>{' '}
                and send <code className="text-foreground">/start</code> or <code className="text-foreground">/id</code>
                — the bot replies with your Chat ID.
              </>
            ) : (
              <>Start your FRX Shield bot with /start (once the backend connects to Telegram).</>
            )}
          </li>
          <li>
            Or message{' '}
            <a
              href="https://t.me/userinfobot"
              target="_blank"
              rel="noreferrer"
              className="text-accent underline"
            >
              @userinfobot
            </a>{' '}
            to get your numeric ID.
          </li>
          <li>Paste the ID above and click Link Telegram — you will get a confirmation in Telegram.</li>
        </ol>
      </details>
    </Card>
  );
}
