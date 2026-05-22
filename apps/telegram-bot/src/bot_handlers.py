from __future__ import annotations

import httpx
from telegram import InlineKeyboardButton, InlineKeyboardMarkup, Update
from telegram.ext import Application, CallbackQueryHandler, CommandHandler, ContextTypes

from callback_store import register_action, register_held_action, resolve_action, resolve_held_action
from config import BACKEND_URL
from formatters import format_start_message


async def start_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not update.effective_chat:
        return
    chat_id = str(update.effective_chat.id)
    await update.message.reply_text(format_start_message(chat_id), parse_mode="Markdown")


async def id_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    if not update.effective_chat or not update.message:
        return
    chat_id = str(update.effective_chat.id)
    await update.message.reply_text(
        f"Your Telegram Chat ID:\n`{chat_id}`\n\nPaste this on the FRX dashboard under *Telegram Alerts*.",
        parse_mode="Markdown",
    )


async def action_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    if not query or not query.data:
        return

    await query.answer()

    parts = query.data.split(":", 1)
    if len(parts) != 2:
        return

    action_prefix, token = parts
    if action_prefix not in {"approve", "kill"}:
        return

    stored = resolve_action(token)
    if not stored:
        await query.edit_message_text(
            f"{query.message.text if query.message else ''}\n\n⚠️ Action expired — open the dashboard to approve or kill.",
        )
        return

    endpoint = "approve" if action_prefix == "approve" else "kill"
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/transaction/{endpoint}",
            json={
                "userOpHash": stored.user_op_hash,
                "walletAddress": stored.wallet_address,
            },
        )

    if response.is_success:
        label = "✅ APPROVED — releasing execution" if action_prefix == "approve" else "🛑 KILLED — execution permanently disabled"
    else:
        detail = response.text[:200]
        label = f"⚠️ Action failed ({response.status_code}): {detail}"

    base_text = query.message.text if query.message and query.message.text else ""
    await query.edit_message_text(f"{base_text}\n\n{label}")


async def held_action_callback(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
    query = update.callback_query
    if not query or not query.data:
        return

    await query.answer()

    parts = query.data.split(":", 1)
    if len(parts) != 2:
        return

    action_prefix, token = parts
    if action_prefix not in {"heldapprove", "helddeny"}:
        return

    stored = resolve_held_action(token)
    if not stored:
        await query.edit_message_text(
            f"{query.message.text if query.message else ''}\n\n⚠️ Action expired — open the dashboard.",
        )
        return

    endpoint = "approve" if action_prefix == "heldapprove" else "deny"
    async with httpx.AsyncClient(timeout=30.0) as client:
        response = await client.post(
            f"{BACKEND_URL}/transaction/held/{endpoint}",
            json={
                "txHash": stored.tx_hash,
                "walletAddress": stored.wallet_address,
            },
        )

    if response.is_success:
        if action_prefix == "heldapprove":
            label = "✅ APPROVED — broadcasting tx"
        else:
            label = (
                "🛑 DENIED — tx not broadcast\n\n"
                "If MetaMask still shows this tx as pending, open Activity → cancel it, "
                "or deny again from the FRX dashboard."
            )
    else:
        detail = response.text[:200]
        label = f"⚠️ Action failed ({response.status_code}): {detail}"

    base_text = query.message.text if query.message and query.message.text else ""
    await query.edit_message_text(f"{base_text}\n\n{label}")


def build_application(token: str) -> Application:
    app = Application.builder().token(token).build()
    app.add_handler(CommandHandler("start", start_command))
    app.add_handler(CommandHandler("id", id_command))
    app.add_handler(CallbackQueryHandler(action_callback, pattern=r"^(approve|kill):"))
    app.add_handler(CallbackQueryHandler(held_action_callback, pattern=r"^(heldapprove|helddeny):"))
    return app


def build_action_keyboard(user_op_hash: str, wallet_address: str) -> InlineKeyboardMarkup:
    approve_token = register_action(user_op_hash, wallet_address, "approve")
    kill_token = register_action(user_op_hash, wallet_address, "kill")
    return InlineKeyboardMarkup(
        [
            [InlineKeyboardButton("✅ Approve Execution", callback_data=f"approve:{approve_token}")],
            [InlineKeyboardButton("🛑 Kill Transaction", callback_data=f"kill:{kill_token}")],
        ]
    )


def build_held_action_keyboard(tx_hash: str, wallet_address: str) -> InlineKeyboardMarkup:
    approve_token = register_held_action(tx_hash, wallet_address, "approve")
    deny_token = register_held_action(tx_hash, wallet_address, "deny")
    return InlineKeyboardMarkup(
        [
            [InlineKeyboardButton("✅ Approve & Broadcast", callback_data=f"heldapprove:{approve_token}")],
            [InlineKeyboardButton("🛑 Deny Transaction", callback_data=f"helddeny:{deny_token}")],
        ]
    )
