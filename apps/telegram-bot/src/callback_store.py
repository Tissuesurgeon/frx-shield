from __future__ import annotations

from dataclasses import dataclass
from itertools import count
from threading import Lock


@dataclass(frozen=True)
class CallbackAction:
    user_op_hash: str
    wallet_address: str
    action: str


@dataclass(frozen=True)
class HeldCallbackAction:
    tx_hash: str
    wallet_address: str
    action: str


_counter = count(1)
_held_counter = count(1)
_lock = Lock()
_store: dict[str, CallbackAction] = {}
_held_store: dict[str, HeldCallbackAction] = {}


def register_action(user_op_hash: str, wallet_address: str, action: str) -> str:
    with _lock:
        token = str(next(_counter))
        _store[token] = CallbackAction(
            user_op_hash=user_op_hash,
            wallet_address=wallet_address,
            action=action,
        )
        return token


def resolve_action(token: str) -> CallbackAction | None:
    with _lock:
        return _store.get(token)


def register_held_action(tx_hash: str, wallet_address: str, action: str) -> str:
    with _lock:
        token = str(next(_held_counter))
        _held_store[token] = HeldCallbackAction(
            tx_hash=tx_hash,
            wallet_address=wallet_address,
            action=action,
        )
        return token


def resolve_held_action(token: str) -> HeldCallbackAction | None:
    with _lock:
        return _held_store.get(token)
