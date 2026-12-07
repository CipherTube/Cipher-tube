#!/usr/bin/env bash
# Print the Android certificate pin for a host: base64 SHA-256 of the
# SubjectPublicKeyInfo of the leaf certificate.
#
#   scripts/android-spki-pin.sh gateway.example.com [port]
#
# Pin the SPKI, not the certificate: a renewed certificate with the same key
# keeps the same pin, which is what makes rotation survivable.
set -euo pipefail
host="${1:?usage: android-spki-pin.sh <host> [port]}"
port="${2:-443}"

chain=$(openssl s_client -servername "$host" -connect "$host:$port" -showcerts </dev/null 2>/dev/null)
[ -n "$chain" ] || { echo "no TLS response from $host:$port" >&2; exit 1; }

echo "# leaf SPKI pin for $host:$port"
printf '%s\n' "$chain" | openssl x509 -pubkey -noout 2>/dev/null \
  | openssl pkey -pubin -outform DER 2>/dev/null \
  | openssl dgst -sha256 -binary | base64

# A backup pin from the issuing CA's key lets a leaf rotation happen without
# shipping a new APK. Print it too, when the server sends a chain.
issuer=$(printf '%s\n' "$chain" | awk '/BEGIN CERTIFICATE/{n++} n==2' )
if [ -n "$issuer" ]; then
  echo "# issuer SPKI pin (candidate backup)"
  printf '%s\n' "$issuer" | openssl x509 -pubkey -noout 2>/dev/null \
    | openssl pkey -pubin -outform DER 2>/dev/null \
    | openssl dgst -sha256 -binary | base64
fi
