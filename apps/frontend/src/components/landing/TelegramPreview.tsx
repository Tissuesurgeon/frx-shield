import { SectionHeading } from '@/components/ui/SectionHeading';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';

export function TelegramPreview() {
  return (
    <section id="telegram" className="py-20 md:py-28 bg-surface-1/30">
      <div className="section-container">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <SectionHeading
            align="left"
            eyebrow="Telegram Approval System"
            title="Real-time security alerts with execution control"
            description="When FRX Shield intercepts a transaction, a Telegram alert is instantly triggered with full risk context and inline Approve / Reject actions."
            className="!text-left md:!mx-0"
          />
          <Card glow className="max-w-md mx-auto lg:ml-auto font-sans">
            <div className="space-y-3 text-sm">
              <p className="font-semibold">🛡️ FRX SHIELD ALERT</p>
              <p className="text-warning font-medium">⚠️ High Risk Transaction Detected</p>
              <p>
                📊 Risk Score: <span className="text-danger font-semibold">9/10 — HIGH</span>
              </p>
              <div>
                <p className="font-medium text-warning">⚠️ Findings:</p>
                <ul className="mt-1 space-y-1 text-muted text-xs">
                  <li>• Infinite approval detected</li>
                  <li>• Contract unverified</li>
                  <li>• Recently deployed contract</li>
                </ul>
              </div>
              <p className="text-xs text-muted">
                💰 <span className="text-foreground">Asset Impact:</span> This contract could
                transfer ALL approved USDC from your wallet.
              </p>
              <p className="text-xs text-muted">
                🧠 <span className="text-foreground">AI Summary:</span> Unlimited approval to an
                unverified contract deployed recently — review before broadcasting.
              </p>
              <div className="flex gap-2 pt-2">
                <Button variant="primary" size="sm" className="flex-1 pointer-events-none">
                  ✅ Approve Transaction
                </Button>
                <Button variant="danger" size="sm" className="flex-1 pointer-events-none">
                  🛑 Reject Transaction
                </Button>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </section>
  );
}
