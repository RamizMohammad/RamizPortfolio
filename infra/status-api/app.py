"""
infra-status: the public face of the VPS for mohammadramiz.in/infra.

Reads the Beszel hub (PocketBase API) and serves one small, cached JSON document: for each server
listed in services.json, the machine's health and, for each service listed under it, whether its
container is running and how much CPU and memory it uses. Nothing else leaves the server: no IPs,
ports, environment, images or containers that are not listed.

It also keeps the site's visitor count: POST /visit from a browser on the site counts a new visitor
once and returns the total. Only the number is stored; nothing about the visitor is.

Standard library only, so the image stays tiny and there is nothing to keep patched but Python.
"""

from __future__ import annotations

import hashlib
import json
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

BESZEL_URL = os.environ.get("BESZEL_URL", "http://beszel:8090").rstrip("/")
BESZEL_EMAIL = os.environ.get("BESZEL_EMAIL", "")
BESZEL_PASSWORD = os.environ.get("BESZEL_PASSWORD", "")
# Which Beszel system is the VPS; the first one when unset.
BESZEL_SYSTEM = os.environ.get("BESZEL_SYSTEM", "")
SERVICES_FILE = os.environ.get("SERVICES_FILE", "/config/services.json")
CACHE_SECONDS = float(os.environ.get("CACHE_SECONDS", "20"))
ALLOW_ORIGINS = {o.strip() for o in os.environ.get("ALLOW_ORIGINS", "https://www.mohammadramiz.in,https://mohammadramiz.in").split(",") if o.strip()}
PORT = int(os.environ.get("PORT", "8080"))

# Visitor count: a single number in a small JSON file on a Docker volume.
DATA_DIR = os.environ.get("DATA_DIR", "/data")
VISITORS_START = int(os.environ.get("VISITORS_START", "0") or 0)
BOTS = re.compile(r"bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|monitor|curl|wget|python|httpclient|scrapy", re.I)

_lock = threading.Lock()
_cache: dict = {"at": 0.0, "body": None}
_token: dict = {"value": "", "at": 0.0}


def _request(path: str, *, data: dict | None = None, auth: bool = True) -> dict:
    req = urllib.request.Request(
        f"{BESZEL_URL}{path}",
        data=json.dumps(data).encode() if data is not None else None,
        headers={"Content-Type": "application/json", **({"Authorization": _token["value"]} if auth and _token["value"] else {})},
        method="POST" if data is not None else "GET",
    )
    with urllib.request.urlopen(req, timeout=8) as res:
        return json.load(res)


def _login() -> None:
    # PocketBase tokens last days; refresh well before that.
    if _token["value"] and time.time() - _token["at"] < 6 * 3600:
        return
    if not (BESZEL_EMAIL and BESZEL_PASSWORD):
        raise RuntimeError("BESZEL_EMAIL and BESZEL_PASSWORD are not set")
    body = _request("/api/collections/users/auth-with-password", data={"identity": BESZEL_EMAIL, "password": BESZEL_PASSWORD}, auth=False)
    _token.update(value=body["token"], at=time.time())


def _records(collection: str, **params: str) -> list[dict]:
    query = urllib.parse.urlencode({"perPage": "50", **params})
    return _request(f"/api/collections/{collection}/records?{query}").get("items", [])


def _num(v, digits: int = 1):
    try:
        return round(float(v), digits)
    except (TypeError, ValueError):
        return None


def _service(s: dict, stats: dict, host_up: bool) -> dict:
    c = stats.get(s.get("container"))
    status = "up" if c else ("down" if stats and host_up else "unknown")
    return {
        "id": s["id"],
        "label": s.get("label", s["id"]),
        "description": s.get("description", ""),
        "kind": s.get("kind", "service"),
        "domain": s.get("domain"),
        "status": status,
        "cpu": _num(c.get("c")) if c else None,
        "memoryMb": _num(c.get("m"), 0) if c else None,
    }


def _server(entry: dict, systems: list[dict], fallback_proxy: dict | None) -> dict:
    """One machine: its host health from Beszel and the services listed for it."""
    wanted = entry.get("system", "")
    system = next((s for s in systems if wanted in (s.get("name"), s.get("id"))), None) if wanted else (systems[0] if systems else None)
    stats: dict = {}
    sampled = None
    info: dict = {}
    status = "unknown"
    if system is not None:
        info = system.get("info") or {}
        status = system.get("status", "unknown")
        # The newest one-minute container sample for this system.
        latest = _records("container_stats", filter=f"system='{system['id']}' && type='1m'", sort="-created", perPage="1")
        stats = {c.get("n"): c for c in (latest[0].get("stats") or [])} if latest else {}
        sampled = latest[0].get("created") if latest else None
    else:
        print(f"infra-status: no Beszel system named {wanted!r}", flush=True)
    host_up = status == "up"
    load = info.get("la") or [info.get("l1"), info.get("l5"), info.get("l15")]
    name = entry.get("label") or (system or {}).get("name") or wanted or "server"
    return {
        "id": entry.get("id") or _slug(name),
        "name": name,
        "description": entry.get("description", ""),
        "status": status,
        "sampledAt": sampled,
        "host": {
            "name": name,
            "status": status,
            "uptimeSeconds": _num(info.get("u"), 0),
            "cpu": _num(info.get("cpu")),
            "memory": _num(info.get("mp")),
            "disk": _num(info.get("dp")),
            "cores": info.get("c") or info.get("t"),
            "load": [x for x in (_num(v, 2) for v in load) if x is not None] or None,
        },
        "proxy": entry.get("proxy", fallback_proxy),
        "services": [_service(s, stats, host_up) for s in entry.get("services", [])],
    }


def _slug(text: str) -> str:
    return "-".join("".join(ch.lower() if ch.isalnum() else " " for ch in text).split()) or "server"


def _snapshot() -> dict:
    with open(SERVICES_FILE, encoding="utf-8") as f:
        config = json.load(f)

    proxy = config.get("proxy", {"label": "nginx", "description": "Reverse proxy and TLS"})
    # Several machines: "servers": [{ "system": <Beszel name>, "services": [...] }, ...].
    # One machine (the original format): "host" and "services" at the top, BESZEL_SYSTEM picks it.
    entries = config.get("servers")
    if not entries:
        entries = [{"system": BESZEL_SYSTEM, "label": config.get("host"), "services": config.get("services", [])}]

    _login()
    systems = _records("systems")
    servers = [_server(e, systems, proxy) for e in entries]
    first = servers[0]
    return {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "proxy": proxy,
        "servers": servers,
        # The single-server fields, kept for clients that predate "servers": the first machine.
        "sampledAt": first["sampledAt"],
        "host": first["host"],
        "services": first["services"],
    }


def snapshot() -> tuple[int, bytes]:
    with _lock:
        if _cache["body"] is not None and time.time() - _cache["at"] < CACHE_SECONDS:
            return 200, _cache["body"]
        try:
            body = json.dumps(_snapshot(), separators=(",", ":")).encode()
            _cache.update(at=time.time(), body=body)
            return 200, body
        except Exception as e:  # noqa: BLE001 — any failure becomes a 503 with the last good copy
            _token["value"] = "" if isinstance(e, urllib.error.HTTPError) and e.code in (401, 403) else _token["value"]
            print(f"infra-status: {type(e).__name__}: {e}", flush=True)
            if _cache["body"] is not None:
                return 200, _cache["body"]
            return 503, json.dumps({"error": "status unavailable"}).encode()


_visits_lock = threading.Lock()
_visits: dict = {"count": None}
# Who was counted in the last day, as salted hashes held only in memory, so one person reloading
# doesn't count twice even if their browser forgets them. The salt is new on every start.
_recent: dict[str, float] = {}
_salt = secrets.token_bytes(16)
VISITS_FILE = os.path.join(DATA_DIR, "visitors.json")


def _visit_count() -> int:
    if _visits["count"] is None:
        try:
            with open(VISITS_FILE, encoding="utf-8") as f:
                _visits["count"] = max(int(json.load(f)["count"]), VISITORS_START)
        except (OSError, ValueError, KeyError):
            _visits["count"] = VISITORS_START
    return _visits["count"]


def record_visit(new: bool, who: str) -> dict:
    """Counts a first visit (once per person per day) and returns the total and, if counted, its number."""
    with _visits_lock:
        count = _visit_count()
        you = None
        now = time.time()
        for k, at in list(_recent.items()):
            if now - at > 86400:
                del _recent[k]
        key = hashlib.sha256(_salt + who.encode()).hexdigest()[:16]
        if new and key not in _recent:
            count += 1
            you = count
            _recent[key] = now
            _visits["count"] = count
            try:
                os.makedirs(DATA_DIR, exist_ok=True)
                tmp = VISITS_FILE + ".tmp"
                with open(tmp, "w", encoding="utf-8") as f:
                    json.dump({"count": count}, f)
                os.replace(tmp, VISITS_FILE)
            except OSError as e:
                print(f"infra-status: can't save the visitor count: {e}", flush=True)
        return {"visitors": count, "you": you}


class Handler(BaseHTTPRequestHandler):
    server_version = "infra-status"
    sys_version = ""

    def _cors(self) -> None:
        origin = self.headers.get("Origin", "")
        if origin in ALLOW_ORIGINS:
            self.send_header("Access-Control-Allow-Origin", origin)
            self.send_header("Vary", "Origin")

    def do_OPTIONS(self) -> None:  # noqa: N802
        self.send_response(204)
        self._cors()
        self.send_header("Access-Control-Allow-Methods", "GET, POST")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Max-Age", "86400")
        self.end_headers()

    def do_GET(self) -> None:  # noqa: N802
        if self.path == "/healthz":
            self.send_response(200)
            self.end_headers()
            self.wfile.write(b"ok")
            return
        if self.path.split("?")[0] not in ("/", "/status"):
            self.send_response(404)
            self.end_headers()
            return
        code, body = snapshot()
        self.send_response(code)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", f"public, max-age={int(CACHE_SECONDS)}")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_POST(self) -> None:  # noqa: N802
        if self.path.split("?")[0] != "/visit":
            self.send_response(404)
            self.end_headers()
            return
        # Only the site itself counts visits, and bots never do.
        if self.headers.get("Origin", "") not in ALLOW_ORIGINS:
            self.send_response(403)
            self.end_headers()
            return
        try:
            length = min(int(self.headers.get("Content-Length") or 0), 1024)
            body = json.loads(self.rfile.read(length) or b"{}")
        except (ValueError, json.JSONDecodeError):
            body = {}
        bot = bool(BOTS.search(self.headers.get("User-Agent", "")))
        who = (self.headers.get("X-Real-IP") or self.headers.get("X-Forwarded-For", "").split(",")[0].strip() or self.client_address[0]) + "|" + self.headers.get("User-Agent", "")
        out = json.dumps(record_visit(bool(body.get("new")) and not bot, who)).encode()
        self.send_response(200)
        self._cors()
        self.send_header("Content-Type", "application/json")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(out)))
        self.end_headers()
        self.wfile.write(out)

    def log_message(self, *args) -> None:  # the proxy already logs requests
        pass


if __name__ == "__main__":
    print(f"infra-status on :{PORT}, reading {BESZEL_URL}", flush=True)
    ThreadingHTTPServer(("0.0.0.0", PORT), Handler).serve_forever()
