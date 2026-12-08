#!/usr/bin/env bash
# Generates throwaway TEST certificates for the cert-check tests.
# Everything here is fake and for local testing only. Never use these anywhere real.
set -euo pipefail
OUT="$(cd "$(dirname "$0")/.." && pwd)/packages/cert-check/test/certs"
mkdir -p "$OUT" && cd "$OUT"
rm -f ./*.crt ./*.key ./*.csr ./*.ext ./*.srl ./*.cnf

cat > root.cnf <<'EOF'
[req]
distinguished_name=dn
prompt=no
x509_extensions=v3
[dn]
C=ET
O=Test Root Authority
CN=Test Root CA
[v3]
basicConstraints=critical,CA:true
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
EOF
openssl req -x509 -newkey rsa:2048 -nodes -keyout root.key -out root.crt -days 3650 -config root.cnf 2>/dev/null
openssl req -x509 -newkey rsa:2048 -nodes -keyout root_other.key -out root_other.crt -days 3650 -config root.cnf 2>/dev/null
# A root with a different name, and a version 1 root (no extensions).
openssl req -x509 -newkey rsa:2048 -nodes -keyout root_diff.key -out root_diff.crt -days 3650 -subj "/C=ET/O=Other Authority/CN=Other Root CA" -addext "basicConstraints=critical,CA:true" 2>/dev/null
# OpenSSL 3.2+ needs -x509v1. Older OpenSSL and LibreSSL make version 1 when there are no extensions.
printf '[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nC=ET\nO=Old Authority\nCN=Old Root CA\n' > v1.cnf
openssl req -x509 -x509v1 -newkey rsa:2048 -nodes -keyout root_v1.key -out root_v1.crt -days 3650 -config v1.cnf 2>/dev/null \
  || openssl req -x509 -newkey rsa:2048 -nodes -keyout root_v1.key -out root_v1.crt -days 3650 -config v1.cnf 2>/dev/null
if ! openssl x509 -in root_v1.crt -noout -text | grep -q "Version: 1 "; then
  echo "Could not make a version 1 test certificate with $(openssl version). Please report this." >&2; exit 1
fi

cat > int.ext <<'EOF'
basicConstraints=critical,CA:true,pathlen:0
keyUsage=critical,keyCertSign,cRLSign
subjectKeyIdentifier=hash
authorityKeyIdentifier=keyid
EOF
openssl req -newkey rsa:2048 -nodes -keyout int.key -out int.csr -subj "/C=ET/O=Test Root Authority/CN=Test OV Issuing CA" 2>/dev/null
openssl x509 -req -in int.csr -CA root.crt -CAkey root.key -CAcreateserial -out int.crt -days 1825 -extfile int.ext 2>/dev/null

leaf() { # name subject policyOID [days] [extra openssl args] [key size]
  cat > "$1.ext" <<EOF
basicConstraints=critical,CA:false
keyUsage=critical,digitalSignature,keyEncipherment
extendedKeyUsage=serverAuth
certificatePolicies=$3
subjectAltName=DNS:app.example-trading.test
authorityKeyIdentifier=keyid
EOF
  openssl req -newkey "rsa:${6:-2048}" -nodes -keyout "$1.key" -out "$1.csr" -subj "$2" 2>/dev/null
  openssl x509 -req -in "$1.csr" -CA int.crt -CAkey int.key -CAcreateserial -out "$1.crt" -days "${4:-365}" -extfile "$1.ext" ${5:-} 2>/dev/null
}
ORG="/C=ET/O=Example Trading PLC/CN=app.example-trading.test"
leaf leaf_ok   "$ORG"                                 2.23.140.1.2.2
leaf leaf_dv   "/C=ET/CN=app.example-trading.test"    2.23.140.1.2.1
leaf leaf_sha1 "$ORG"                                 2.23.140.1.2.2 365 -sha1
leaf leaf_ev     "$ORG"                               2.23.140.1.1
leaf leaf_iv     "$ORG"                               2.23.140.1.2.3
leaf leaf_nopol  "$ORG"                               1.3.6.1.4.1.99999.1
leaf leaf_long   "$ORG"                               2.23.140.1.2.2 2500
leaf leaf_short  "$ORG"                               2.23.140.1.2.2 365 "" 1024
openssl req -x509 -newkey rsa:2048 -nodes -keyout ss.key -out leaf_selfsigned.crt -days 365 -subj "$ORG" 2>/dev/null

# The same certificate in binary DER form, and bundled with its key as a .p12 (which must be refused).
openssl x509 -in leaf_ok.crt -outform DER -out leaf_ok.der
openssl pkcs12 -export -in leaf_ok.crt -inkey leaf_ok.key -out leaf_ok.p12 -passout pass:test-only 2>/dev/null

rm -f ./*.csr ./*.ext ./*.srl ./*.cnf
echo "Test certificates written to $OUT"
