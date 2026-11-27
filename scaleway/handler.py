"""API des rendez-vous, à déployer en Serverless Function Scaleway (runtime Python 3.11+).

Elle garde la clé d'accès Scaleway côté serveur et range chaque rendez-vous dans le bucket
Object Storage, un fichier JSON par rendez-vous : rdv/<id>.json.

Routes (le site appelle la fonction avec ces chemins) :
  GET    /rdv           -> {"items": [...]}
  POST   /rdv           -> crée un rendez-vous, renvoie l'objet avec son id
  PUT    /rdv/<id>      -> remplace le rendez-vous
  DELETE /rdv/<id>      -> supprime le rendez-vous
  POST   /import        -> {"items": [...], "once": bool} import en masse, renvoie {"count": n}.
                           Avec once=true, n'importe qu'une seule fois (marqueur meta/seeded.json).

Variables d'environnement :
  BUCKET          nom du bucket (ex. ybc-tfr-agenda)
  REGION          région du bucket (fr-par par défaut)
  ALLOWED_ORIGIN  origine autorisée à appeler l'API (ex. https://g3rm1.github.io)
Secrets :
  SCW_ACCESS_KEY  clé d'accès d'une clé API Scaleway
  SCW_SECRET_KEY  clé secrète de cette clé API

Aucune dépendance : seulement la bibliothèque standard Python.
"""

import datetime
import hashlib
import hmac
import json
import os
import re
import secrets
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor

BUCKET = os.environ.get("BUCKET", "")
REGION = os.environ.get("REGION", "fr-par")
ALLOWED_ORIGIN = os.environ.get("ALLOWED_ORIGIN", "*")
ACCESS_KEY = os.environ.get("SCW_ACCESS_KEY", "")
SECRET_KEY = os.environ.get("SCW_SECRET_KEY", "")

PREFIX = "rdv/"
SEEDED_MARKER = "meta/seeded.json"   # posé après le premier chargement des rendez-vous de départ
AM_IDS = {"william", "thibault", "camille", "luisa", "jc", "anna"}
DAYS = {"lun", "mar", None}
STATUSES = {"ok", "heure", "incertain", "jour"}
ID_RE = re.compile(r"^[A-Za-z0-9_-]{1,60}$")
TIME_RE = re.compile(r"^(\d{2}:\d{2})?$")
MAX_BODY = 200_000
MAX_ITEMS = 500


# --------------------------------------------------------------------------- S3 (SigV4)

def _hmac(key: bytes, msg: str) -> bytes:
    return hmac.new(key, msg.encode(), hashlib.sha256).digest()


def _quote(s: str, safe: str = "-_.~") -> str:
    return urllib.parse.quote(s, safe=safe)


def s3_request(method, key="", query=None, body=b"", content_type=None, now=None):
    """Requête signée (AWS Signature V4) vers l'Object Storage Scaleway. Renvoie (status, bytes)."""
    host = f"{BUCKET}.s3.{REGION}.scw.cloud"
    now = now or datetime.datetime.now(datetime.timezone.utc)
    amz_date = now.strftime("%Y%m%dT%H%M%SZ")
    date = now.strftime("%Y%m%d")
    path = "/" + _quote(key, safe="/-_.~")
    canonical_query = "&".join(f"{_quote(k)}={_quote(str(v))}" for k, v in sorted((query or {}).items()))
    payload_hash = hashlib.sha256(body).hexdigest()

    headers = {"host": host, "x-amz-content-sha256": payload_hash, "x-amz-date": amz_date}
    if content_type:
        headers["content-type"] = content_type
    signed_headers = ";".join(sorted(headers))
    canonical_headers = "".join(f"{k}:{headers[k]}\n" for k in sorted(headers))
    canonical_request = "\n".join([method, path, canonical_query, canonical_headers, signed_headers, payload_hash])

    scope = f"{date}/{REGION}/s3/aws4_request"
    string_to_sign = "\n".join(["AWS4-HMAC-SHA256", amz_date, scope, hashlib.sha256(canonical_request.encode()).hexdigest()])
    signing_key = _hmac(_hmac(_hmac(_hmac(("AWS4" + SECRET_KEY).encode(), date), REGION), "s3"), "aws4_request")
    signature = hmac.new(signing_key, string_to_sign.encode(), hashlib.sha256).hexdigest()
    authorization = (f"AWS4-HMAC-SHA256 Credential={ACCESS_KEY}/{scope}, "
                     f"SignedHeaders={signed_headers}, Signature={signature}")

    url = f"https://{host}{path}" + (f"?{canonical_query}" if canonical_query else "")
    req_headers = {k: v for k, v in headers.items() if k != "host"}
    req_headers["Authorization"] = authorization
    req = urllib.request.Request(url, data=body if method in ("PUT", "POST") else None, method=method, headers=req_headers)
    try:
        with urllib.request.urlopen(req, timeout=10) as res:
            return res.status, res.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


# --------------------------------------------------------------------------- Stockage

def list_keys():
    keys, token = [], None
    while True:
        query = {"list-type": "2", "prefix": PREFIX}
        if token:
            query["continuation-token"] = token
        status, body = s3_request("GET", "", query)
        if status != 200:
            raise RuntimeError(f"Liste du bucket impossible ({status})")
        root = ET.fromstring(body)
        ns = {"s3": root.tag.split("}")[0].strip("{")} if root.tag.startswith("{") else {}
        find = (lambda el, tag: el.findall(f"s3:{tag}", ns)) if ns else (lambda el, tag: el.findall(tag))
        for c in find(root, "Contents"):
            k = c.find("s3:Key", ns) if ns else c.find("Key")
            if k is not None and k.text and k.text.startswith(PREFIX) and k.text.endswith(".json"):
                keys.append(k.text)
        truncated = find(root, "IsTruncated")
        nxt = find(root, "NextContinuationToken")
        if truncated and truncated[0].text == "true" and nxt:
            token = nxt[0].text
        else:
            return keys


def get_item(key):
    status, body = s3_request("GET", key)
    if status != 200:
        return None
    try:
        item = json.loads(body)
    except ValueError:
        return None
    item["id"] = key[len(PREFIX):-len(".json")]
    return item


def put_item(item_id, item):
    body = json.dumps(item, ensure_ascii=False).encode()
    status, _ = s3_request("PUT", f"{PREFIX}{item_id}.json", body=body, content_type="application/json")
    if status not in (200, 201):
        raise RuntimeError(f"Écriture impossible ({status})")


def delete_item(item_id):
    status, _ = s3_request("DELETE", f"{PREFIX}{item_id}.json")
    if status not in (200, 204, 404):
        raise RuntimeError(f"Suppression impossible ({status})")


# --------------------------------------------------------------------------- Validation

class Invalid(ValueError):
    pass


def _text(v, field, max_len, required=False):
    if v is None:
        v = ""
    if not isinstance(v, str):
        raise Invalid(f"{field} doit être du texte")
    v = v.strip()
    if required and not v:
        raise Invalid(f"{field} est obligatoire")
    if len(v) > max_len:
        raise Invalid(f"{field} dépasse {max_len} caractères")
    return v


def clean(data):
    """Ne garde que les champs connus, avec des types et des tailles sûrs."""
    if not isinstance(data, dict):
        raise Invalid("rendez-vous invalide")
    ams = data.get("ams")
    if not isinstance(ams, list) or not ams or not all(a in AM_IDS for a in ams) or len(ams) > len(AM_IDS):
        raise Invalid("AM inconnu ou manquant")
    day = data.get("day")
    if day not in DAYS:
        raise Invalid("jour invalide")
    start, end = data.get("start") or "", data.get("end") or ""
    if not isinstance(start, str) or not isinstance(end, str) or not TIME_RE.match(start) or not TIME_RE.match(end):
        raise Invalid("heure invalide (format 14:30)")
    status = data.get("status") or "ok"
    if status not in STATUSES:
        raise Invalid("statut invalide")
    contacts = data.get("contacts") or []
    if not isinstance(contacts, list) or len(contacts) > 12:
        raise Invalid("12 interlocuteurs maximum")
    clean_contacts = []
    for c in contacts:
        if not isinstance(c, dict):
            raise Invalid("interlocuteur invalide")
        clean_contacts.append({
            "n": _text(c.get("n"), "nom", 120, required=True),
            "r": _text(c.get("r"), "fonction", 120),
            "phone": _text(c.get("phone"), "téléphone", 40),
            "nophone": bool(c.get("nophone")),
        })
    return {
        "client": _text(data.get("client"), "client", 120, required=True),
        "ams": list(dict.fromkeys(ams)),
        "day": day,
        "start": start,
        "end": end,
        "window": _text(data.get("window"), "créneau", 60),
        "status": status,
        "contacts": clean_contacts,
        "note": _text(data.get("note"), "note", 300),
        "seed": bool(data.get("seed")),
        "alert": bool(data.get("alert")),
        "createdBy": _text(data.get("createdBy"), "auteur", 40),
        "updatedBy": _text(data.get("updatedBy"), "auteur", 40),
    }


def stamp(item, field):
    item[field] = datetime.datetime.now(datetime.timezone.utc).isoformat(timespec="seconds")
    return item


# --------------------------------------------------------------------------- HTTP

def response(status, payload=None):
    headers = {
        "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
        "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Max-Age": "86400",
        "Content-Type": "application/json; charset=utf-8",
        "Cache-Control": "no-store",
    }
    body = "" if payload is None else json.dumps(payload, ensure_ascii=False)
    return {"statusCode": status, "headers": headers, "body": body}


def read_json(event):
    body = event.get("body") or ""
    if event.get("isBase64Encoded"):
        import base64
        body = base64.b64decode(body).decode()
    if len(body) > MAX_BODY:
        raise Invalid("requête trop volumineuse")
    try:
        return json.loads(body or "null")
    except ValueError:
        raise Invalid("JSON invalide")


def route(method, path, event):
    parts = [p for p in path.split("/") if p]

    if method == "GET" and parts == ["rdv"]:
        keys = list_keys()
        with ThreadPoolExecutor(max_workers=8) as pool:
            items = [i for i in pool.map(get_item, keys) if i]
        return response(200, {"items": items})

    if method == "POST" and parts == ["rdv"]:
        item = stamp(clean(read_json(event)), "createdAt")
        item_id = secrets.token_urlsafe(9)
        put_item(item_id, item)
        return response(201, {**item, "id": item_id})

    if method == "PUT" and len(parts) == 2 and parts[0] == "rdv" and ID_RE.match(parts[1]):
        existing = get_item(f"{PREFIX}{parts[1]}.json")
        if existing is None:
            return response(404, {"error": "rendez-vous introuvable"})
        item = stamp(clean(read_json(event)), "updatedAt")
        item["createdAt"] = existing.get("createdAt", "")
        item["createdBy"] = existing.get("createdBy", "")
        item["seed"] = bool(existing.get("seed"))
        put_item(parts[1], item)
        return response(200, {**item, "id": parts[1]})

    if method == "DELETE" and len(parts) == 2 and parts[0] == "rdv" and ID_RE.match(parts[1]):
        delete_item(parts[1])
        return response(200, {"ok": True})

    if method == "POST" and parts == ["import"]:
        data = read_json(event)
        once = isinstance(data, dict) and bool(data.get("once"))
        if once and s3_request("GET", SEEDED_MARKER)[0] == 200:
            return response(200, {"count": 0})
        items = data.get("items") if isinstance(data, dict) else None
        if not isinstance(items, list) or len(items) > MAX_ITEMS:
            raise Invalid(f"liste de {MAX_ITEMS} rendez-vous maximum attendue")
        prepared = []
        for raw in items:
            item_id = raw.get("id") if isinstance(raw, dict) else None
            if not (isinstance(item_id, str) and ID_RE.match(item_id)):
                item_id = secrets.token_urlsafe(9)
            prepared.append((item_id, stamp(clean(raw), "createdAt")))
        with ThreadPoolExecutor(max_workers=8) as pool:
            list(pool.map(lambda p: put_item(*p), prepared))
        if once:
            s3_request("PUT", SEEDED_MARKER, body=b"{}", content_type="application/json")
        return response(200, {"count": len(prepared)})

    return response(404, {"error": "route inconnue"})


def handle(event, context):
    method = (event.get("httpMethod") or "GET").upper()
    if method == "OPTIONS":
        return response(204)
    if not (BUCKET and ACCESS_KEY and SECRET_KEY):
        return response(500, {"error": "fonction mal configurée : BUCKET, SCW_ACCESS_KEY et SCW_SECRET_KEY sont requis"})
    try:
        return route(method, event.get("path") or "/", event)
    except Invalid as e:
        return response(400, {"error": str(e)})
    except Exception as e:  # noqa: BLE001 - on renvoie une erreur lisible au site
        return response(502, {"error": str(e)})
