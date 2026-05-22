def format_start_message(chat_id: str) -> str:
    return f"""🛡️ *Welcome to FRX Shield*

Your Telegram Chat ID:
`{chat_id}`

*Next steps*
1. Open the FRX dashboard and connect your MetaMask Smart Account
2. Paste the Chat ID above under *Telegram Alerts*
3. Grant ERC-7715 delegation

You will receive notifications here when your wallet connects and when risky transactions are intercepted.

Send /id anytime to see your Chat ID again."""


def format_shield_alert(payload: dict) -> str:
    findings = payload.get("findings") or []
    findings_text = "\n".join(f"- {item.get('message', '')}" for item in findings) or "- Analysis complete"
    ai = payload.get("ai") or {}
    behavior = payload.get("behaviorMessage")
    behavior_block = f"\n🧠 *Behavioral Warning:*\n{behavior}" if behavior else ""
    target = payload.get("targetContract")
    target_block = f"\n📍 *Target:* `{target}`" if target else ""

    return f"""🛡️ *FRX SHIELD ALERT*

⏳ Pending Execution ({payload.get('etaSeconds', 0)}s remaining)

📊 Threat Level: *{payload.get('threatLevel', 'UNKNOWN')}* ({payload.get('riskScore', 0)}/10)

⚠️ *Findings:*
{findings_text}{target_block}

💰 *Asset Impact:*
{ai.get('assetImpact', 'Unknown')}{behavior_block}

🧠 *AI Summary:*
{ai.get('humanExplanation', 'Analysis complete')}"""


def format_wallet_connected(payload: dict) -> str:
    headline = "Wallet connected" if payload.get("isNew") else "Wallet reconnected"
    return f"""🛡️ *FRX Shield — {headline}*

👛 *Owner EOA:* `{payload.get('ownerEoa')}`
🔐 *Smart Account:* `{payload.get('smartAccountAddress')}`

You will receive transaction alerts in this chat when FRX intercepts risky UserOperations."""


def format_telegram_linked(payload: dict) -> str:
    smart_account = payload.get("smartAccountAddress")
    if smart_account:
        smart_account_line = f"\n🔐 *Smart Account:* `{smart_account}`"
    else:
        smart_account_line = "\n\nConnect your MetaMask Smart Account on the dashboard to start monitoring."

    return f"""✅ *FRX Shield alerts enabled*

This chat is linked to wallet `{payload.get('walletAddress')}`.{smart_account_line}

You will be notified here when your wallet connects and when transactions are held for review."""


def format_held_alert(payload: dict) -> str:
    findings = payload.get("findings") or []
    findings_text = "\n".join(f"- {item.get('message', '')}" for item in findings) or "- Analysis complete"
    ai = payload.get("ai") or {}
    behavior = payload.get("behaviorMessage")
    behavior_block = f"\n🧠 *Behavioral Warning:*\n{behavior}" if behavior else ""
    target = payload.get("targetContract")
    target_block = f"\n📍 *Target:* `{target}`" if target else ""

    return f"""🛡️ *FRX EOA ALERT*

📊 Threat Level: *{payload.get('threatLevel', 'UNKNOWN')}* ({payload.get('riskScore', 0)}/10)

⚠️ *Findings:*
{findings_text}{target_block}

💰 *Asset Impact:*
{ai.get('assetImpact', 'Unknown')}{behavior_block}

🧠 *AI Summary:*
{ai.get('humanExplanation', 'Analysis complete')}

👛 *EOA:* `{payload.get('walletAddress')}`
🔗 *Tx:* `{payload.get('txHash')}`"""


def format_held_pending(payload: dict) -> str:
    target = payload.get("targetContract")
    target_block = f"\n📍 *Target:* `{target}`" if target else ""

    return f"""🛡️ *FRX EOA — Transaction Held*

Your wallet transaction was intercepted and is pending review.

👛 *EOA:* `{payload.get('walletAddress')}`
🔗 *Tx:* `{payload.get('txHash')}`{target_block}

Risk analysis is running. Use the buttons below to approve or deny, or wait for the full alert."""
