#!/usr/bin/env python3
"""Validate the Android network security config.

Fails closed on a malformed pin set. Warns when release pinning is absent,
unless ANDROID_REQUIRE_PINS=1, in which case absence is a failure.

Android ignores a <pin-set> entirely once its expiration passes, which fails
open rather than closed. That is why expiration is checked here.
"""

import base64
import binascii
import datetime as dt
import os
import re
import sys
import xml.etree.ElementTree as ET

CONFIG = "mobile/android/app/src/main/res/xml/network_security_config.xml"
PLACEHOLDERS = (
    "PRIMARY_SPKI_PIN",
    "BACKUP_SPKI_PIN",
    "GATEWAY_HOST_PLACEHOLDER",
    "example.com",
)
MIN_EXPIRY_DAYS = 30
WARN_EXPIRY_DAYS = 90


def fail(msg):
    print(f"::error::{msg}")
    return 1


def main(path=CONFIG):
    if not os.path.exists(path):
        return fail(f"{path} not found")
    try:
        root = ET.parse(path).getroot()
    except ET.ParseError as e:
        return fail(f"{path} is not valid XML: {e}")

    problems = 0
    base = root.find("base-config")
    if base is None or base.get("cleartextTrafficPermitted") != "false":
        problems += fail('base-config must set cleartextTrafficPermitted="false"')

    pin_sets = [p for d in root.findall("domain-config") for p in d.findall("pin-set")]
    if not pin_sets:
        msg = "no <pin-set> in the release policy: TLS pinning is not shipped (Phase 4 A3 open)"
        if os.environ.get("ANDROID_REQUIRE_PINS") == "1":
            return fail(msg)
        print(f"::warning::{msg}")
        return problems

    today = dt.date.today()
    for d in root.findall("domain-config"):
        domains = [x.text.strip() for x in d.findall("domain") if x.text]
        if not domains:
            problems += fail("domain-config has no <domain>")
        for dom in domains:
            if any(p in dom for p in PLACEHOLDERS):
                problems += fail(f"placeholder domain left in config: {dom}")
        for ps in d.findall("pin-set"):
            exp = ps.get("expiration")
            if not exp:
                problems += fail(
                    "pin-set has no expiration; rotation risk is unbounded"
                )
            else:
                try:
                    days = (dt.date.fromisoformat(exp) - today).days
                except ValueError:
                    problems += fail(f"pin-set expiration is not an ISO date: {exp}")
                    days = None
                if days is not None:
                    if days < MIN_EXPIRY_DAYS:
                        problems += fail(
                            f"pin-set expires in {days} days; Android fails open after that"
                        )
                    elif days < WARN_EXPIRY_DAYS:
                        print(
                            f"::warning::pin-set expires in {days} days, rotate the pins"
                        )
            pins = [
                p
                for p in ps.findall("pin")
                if (p.get("digest") or "").upper() == "SHA-256"
            ]
            if len(pins) < 2:
                problems += fail(
                    f"pin-set has {len(pins)} SHA-256 pin(s); a backup pin is required"
                )
            for p in pins:
                val = (p.text or "").strip()
                if any(ph in val for ph in PLACEHOLDERS):
                    problems += fail("placeholder pin left in config")
                    continue
                try:
                    raw = base64.b64decode(val, validate=True)
                except (binascii.Error, ValueError):
                    problems += fail(f"pin is not valid base64: {val[:16]}...")
                    continue
                if len(raw) != 32:
                    problems += fail(
                        f"pin decodes to {len(raw)} bytes, expected 32 (SHA-256)"
                    )
                if not re.fullmatch(r"[A-Za-z0-9+/]{43}=", val):
                    problems += fail(f"pin is not 44-character base64: {val[:16]}...")

    if problems == 0:
        print(f"android pin check passed ({len(pin_sets)} pin-set(s))")
    return problems


if __name__ == "__main__":
    sys.exit(1 if main(*sys.argv[1:]) else 0)
