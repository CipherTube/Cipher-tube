# CypherTube Mobile (Android / Capacitor)

Scaffold for the APK distribution target. Full build pipeline: see [BUILD.md](../BUILD.md). Plan: [PLATFORM_SHIP_PLAN.md](../PLATFORM_SHIP_PLAN.md).

## Layout
- `capacitor.config.ts` - Capacitor 6 config (appId org.ciphertube.app, webDir `www` populated from `../ui/dist`)
- `android/` - minimal Android project skeleton (manifest, gradle, network security config)

## Status (v1.6.0, Phase 2 kickoff)
- [x] Project scaffold + signing config structure
- [x] Network security config (cleartext disabled; cert pins to be added before release)
- [x] Static UI bundle exists at `ui/public/` (Phase 0/1 complete — PWA installable)
- [ ] Keystore-backed token store (Phase 2) — spec: [docs/KEYSTORE_TOKEN_STORE.md](../docs/KEYSTORE_TOKEN_STORE.md)
- [ ] SQLCipher encrypted local cache (Phase 2)
- [ ] Point Capacitor WebView at the static bundle / production gateway
- [ ] First installable build (v1.6.0-beta.1)

Depends on Phase 0: UI bundle extraction from `src/server.ts` (see issue #466).

## Certificate pinning (Phase 4, A3)

The network security config disables cleartext and trusts system anchors only.
That is not pinning. Release pinning is added as a `<domain-config>` with a
`<pin-set>` once the production gateway certificate exists.

**Pin format.** Android pins the base64 SHA-256 of the certificate's
SubjectPublicKeyInfo. This is not the desktop value: `desktop/main.js` pins the
hex SHA-256 of the whole leaf certificate, so copying it here never matches.

**Generate the pins.**

```
scripts/android-spki-pin.sh gateway.example.com
```

That prints the leaf SPKI pin and, when the server sends a chain, the issuer
SPKI pin as a rotation backup. Paste both into the `<pin-set>` in
`android/app/src/main/res/xml/network_security_config.xml` and uncomment the
`<domain-config>` block.

**Validate.**

```
python3 scripts/check_android_pins.py
```

The check runs in CI and requires at least two pins, an `expiration` more than
30 days out, and 44-character base64. It fails on any placeholder left behind.

**Rotation.** Android ignores a `<pin-set>` once `expiration` passes, which
fails open rather than closed. Ship a backup pin and rotate before the date,
then raise it in the next release. Never set an expiration you will not revisit.

**Still open.** A release build with pins in place should be tested against a
substituted gateway certificate to prove the pin rejects it. That test needs a
device or emulator and does not exist yet.
