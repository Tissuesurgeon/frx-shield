from __future__ import annotations

import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field
from telegram.error import TelegramError

from bot_handlers import build_action_keyboard, build_application, build_held_action_keyboard
from config import TELEGRAM_BOT_TOKEN
from formatters import format_held_alert, format_held_pending, format_shield_alert, format_telegram_linked, format_wallet_connected

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("frx.telegram")

bot_app = build_application(TELEGRAM_BOT_TOKEN) if TELEGRAM_BOT_TOKEN else None
bot_username: str | None = None
bot_ready = False


class ShieldAlertBody(BaseModel):
    chatId: str
    userOpHash: str
    pendingId: str
    walletAddress: str
    etaSeconds: int = 0
    riskScore: int = 0
    threatLevel: str = "UNKNOWN"
    findings: list[dict] = Field(default_factory=list)
    ai: dict = Field(default_factory=dict)
    behaviorMessage: str | None = None
    targetContract: str | None = None


class WalletConnectedBody(BaseModel):
    chatId: str
    ownerEoa: str
    smartAccountAddress: str
    isNew: bool = False


class TelegramLinkedBody(BaseModel):
    chatId: str
    walletAddress: str
    smartAccountAddress: str | None = None


class HeldAlertBody(BaseModel):
    chatId: str
    txHash: str
    walletAddress: str
    riskScore: int = 0
    threatLevel: str = "UNKNOWN"
    findings: list[dict] = Field(default_factory=list)
    ai: dict = Field(default_factory=dict)
    behaviorMessage: str | None = None
    targetContract: str | None = None


class HeldPendingBody(BaseModel):
    chatId: str
    txHash: str
    walletAddress: str
    targetContract: str | None = None


class NotifyResponse(BaseModel):
    ok: bool


@asynccontextmanager
async def lifespan(_app: FastAPI):
    global bot_username, bot_ready

    if not bot_app:
        logger.warning("TELEGRAM_BOT_TOKEN not set — Telegram bot disabled")
        yield
        return

    try:
        await bot_app.initialize()
        me = await bot_app.bot.get_me()
        bot_username = me.username
        await bot_app.start()
        await bot_app.updater.start_polling(drop_pending_updates=True)
        bot_ready = True
        logger.info("Telegram bot started as @%s", bot_username)
    except Exception as err:
        bot_ready = False
        logger.exception("Telegram bot failed to start: %s", err)

    yield

    if bot_app and bot_ready:
        await bot_app.updater.stop()
        await bot_app.stop()
        await bot_app.shutdown()
        bot_ready = False


app = FastAPI(title="FRX Shield Telegram Bot", lifespan=lifespan)


async def send_markdown(chat_id: str, text: str, reply_markup=None) -> None:
    if not bot_app or not bot_ready:
        raise HTTPException(status_code=503, detail="Telegram bot not connected")

    try:
        await bot_app.bot.send_message(
            chat_id=chat_id,
            text=text,
            parse_mode="Markdown",
            reply_markup=reply_markup,
        )
    except TelegramError as err:
        err_text = str(err).lower()
        if "parse" in err_text or "can't find end" in err_text:
            logger.warning("Markdown parse failed, retrying as plain text: %s", err)
            try:
                await bot_app.bot.send_message(
                    chat_id=chat_id,
                    text=text,
                    reply_markup=reply_markup,
                )
                return
            except TelegramError as retry_err:
                logger.warning("Failed to send Telegram message: %s", retry_err)
                raise HTTPException(status_code=502, detail=str(retry_err)) from retry_err

        logger.warning("Failed to send Telegram message: %s", err)
        raise HTTPException(status_code=502, detail=str(err)) from err


@app.get("/health")
async def health():
    return {"ok": True, "enabled": bot_ready, "username": bot_username}


@app.get("/bot-info")
async def bot_info():
    return {"enabled": bot_ready, "username": bot_username}


@app.post("/notify/shield-alert", response_model=NotifyResponse)
async def notify_shield_alert(body: ShieldAlertBody):
    text = format_shield_alert(body.model_dump())
    keyboard = build_action_keyboard(body.userOpHash, body.walletAddress)
    await send_markdown(body.chatId, text, reply_markup=keyboard)
    return NotifyResponse(ok=True)


@app.post("/notify/wallet-connected", response_model=NotifyResponse)
async def notify_wallet_connected(body: WalletConnectedBody):
    text = format_wallet_connected(body.model_dump())
    await send_markdown(body.chatId, text)
    return NotifyResponse(ok=True)


@app.post("/notify/held-pending", response_model=NotifyResponse)
async def notify_held_pending(body: HeldPendingBody):
    text = format_held_pending(body.model_dump())
    keyboard = build_held_action_keyboard(body.txHash, body.walletAddress)
    await send_markdown(body.chatId, text, reply_markup=keyboard)
    return NotifyResponse(ok=True)


@app.post("/notify/held-alert", response_model=NotifyResponse)
async def notify_held_alert(body: HeldAlertBody):
    text = format_held_alert(body.model_dump())
    keyboard = build_held_action_keyboard(body.txHash, body.walletAddress)
    await send_markdown(body.chatId, text, reply_markup=keyboard)
    return NotifyResponse(ok=True)


@app.post("/notify/telegram-linked", response_model=NotifyResponse)
async def notify_telegram_linked(body: TelegramLinkedBody):
    text = format_telegram_linked(body.model_dump())
    await send_markdown(body.chatId, text)
    return NotifyResponse(ok=True)
