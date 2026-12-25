#!/usr/bin/env bash
# Tests the image against a mock of the APIs. Needs docker and curl only.
#   nginx/test.sh            builds the image first
#   nginx/test.sh my-image   tests an existing image
# The real TTLs are hours, so the expiry tests run with a copy of api-cache.conf
# whose TTLs are cut to seconds; everything else is the shipped config.
set -euo pipefail
cd "$(dirname "$0")/.."

NODE=$(sed -n 's/^FROM \(node:[^ ]*\).*/\1/p' Dockerfile)
OPENSSL=alpine/openssl@sha256:72ac6c059a033219aa3360ed623af5f77e875f03e8ed652c6a122b40c940e272
KEY=SECRETKEY0123456789
ID=mc-test-$$
TMP=$(mktemp -d)
FAILED=0

cleanup() {
    docker ps -aq --filter "label=$ID" | xargs -r docker rm -f >/dev/null
    docker network rm "$ID" >/dev/null 2>&1 || true
    rm -rf "$TMP"
}
trap cleanup EXIT

IMAGE=${1:-}
if [ -z "$IMAGE" ]; then
    IMAGE=mission-control:test
    docker build -t "$IMAGE" .
fi

ok()   { echo "ok    $1"; }
fail() { echo "FAIL  $1"; FAILED=1; }
is()   { if [ "$2" = "$3" ]; then ok "$1"; else fail "$1: expected '$3', got '$2'"; fi; }
has()  { if grep -qiE -- "$3" <<<"$2"; then ok "$1"; else fail "$1: no '$3' in: $2"; fi; }
hasnt(){ if grep -qiE -- "$3" <<<"$2"; then fail "$1: found '$3'"; else ok "$1"; fi; }

# --- mock APIs: TLS on 443, control port 8000 -------------------------------
openssl() { docker run --rm --user "$(id -u):$(id -g)" -v "$TMP:/c" -w /c "$OPENSSL" "$@" 2>/dev/null; }
openssl req -x509 -newkey rsa:2048 -nodes -days 2 -subj /CN=test-ca -keyout ca.key -out ca.crt
openssl req -newkey rsa:2048 -nodes -subj /CN=mock -keyout mock.key -out mock.csr
echo 'subjectAltName=DNS:api.nasa.gov,DNS:ll.thespacedevs.com' >"$TMP/ext"
openssl x509 -req -in mock.csr -CA ca.crt -CAkey ca.key -CAcreateserial -days 2 -extfile ext -out mock.crt
cat >"$TMP/mock.js" <<'JS'
const fs = require('fs'), zlib = require('zlib');
let mode = 'ok', seen = [], n = 0;
require('https').createServer({ key: fs.readFileSync('/c/mock.key'), cert: fs.readFileSync('/c/mock.crt') }, (req, res) => {
  seen.push(`${req.method} ${req.headers.host}${req.url} ${JSON.stringify(req.headers)}`);
  const self = `https://${req.headers.host}${req.url}`;
  const body = JSON.stringify({ n: ++n, links: { self }, pad: 'x'.repeat(40000) });
  res.setHeader('Set-Cookie', 'a=b'); res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Cache-Control', 'no-store'); res.setHeader('Vary', '*'); res.setHeader('Link', `<${self}>`);
  if (mode === 'hang') return;
  if (mode === 'slow') return setTimeout(() => res.end(body), 3000);
  if (mode === 'redirect') { res.writeHead(302, { Location: self }); return res.end(self); }
  if (mode === 'cut') { res.writeHead(200, { 'Content-Length': body.length + 100 }); return res.write(body, () => res.destroy()); }
  if (mode === 'gzip') { res.setHeader('Content-Encoding', 'gzip'); return res.end(zlib.gzipSync(body)); }
  if (mode !== 'ok') res.statusCode = Number(mode);
  res.end(body);
}).listen(443);
require('http').createServer((req, res) => {
  const [, cmd, arg] = req.url.split('/');
  if (cmd === 'mode') { mode = arg; seen = []; }
  res.end(cmd === 'count' ? String(seen.length) : seen.join('\n'));
}).listen(8000);
JS
chmod -R a+rX "$TMP"
docker network create "$ID" >/dev/null
MOCK=$(docker run -d --label "$ID" --network "$ID" --network-alias api.nasa.gov --network-alias ll.thespacedevs.com \
    -p 127.0.0.1::8000 -v "$TMP:/c:ro" "$NODE" node /c/mock.js)
CTL=$(docker port "$MOCK" 8000 | head -1)
mock()  { curl -fs --retry 20 --retry-all-errors --retry-delay 1 "http://$CTL/$1"; }

# --- helpers for the image under test ---------------------------------------
sed -E 's/\b(14400|10800|900)\b/3/; s/\b120\b/1/; s/rate=1r\/m/rate=100r\/s/' nginx/api-cache.conf >"$TMP/short.conf"
chmod a+r "$TMP/short.conf"
CA=(-v "$TMP/ca.crt:/etc/ssl/certs/ca-certificates.crt:ro")
SHORT=(-v "$TMP/short.conf:/etc/nginx/api-cache.conf:ro")
LIMITS=(-m 32m --memory-swap 32m --cpus 0.05)
HARDENED=(--user 101 --read-only --cap-drop ALL --tmpfs /tmp --sysctl net.ipv4.ip_unprivileged_port_start=0)
start() {   # sets C (container) and URL
    C=$(docker run -d --label "$ID" -p 127.0.0.1::80 "$@" "$IMAGE")
    URL=http://$(docker port "$C" 80 | head -1)
    curl -fsS -o /dev/null --retry 30 --retry-all-errors --retry-delay 1 "$URL/healthz" 2>/dev/null \
        || { docker logs "$C"; echo "FAIL  container did not start"; exit 1; }
}
get()    { curl -sS -i -m 60 "$@" | tr -d '\r' | cut -c1-2000; }
header() { sed -n "s/^$2: //Ip" <<<"$1" | head -1; }
status() { head -1 <<<"$1" | cut -d' ' -f2; }

echo "# shipped config, default run mode"
mock mode/ok
start --network "$ID" "${CA[@]}" "${LIMITS[@]}" -e "NASA_API_KEY=$KEY" -e TZ=Asia/Tokyo
MAIN=$C
for p in / /index.html /healthz /nope /assets/nope.js /api/nasa/apod /api/nope; do
    r=$(get "$URL$p")
    has "CSP on $p ($(status "$r"))" "$r" "^content-security-policy: .*frame-ancestors 'self' https://\*\.dporkov\.tech"
    has "nosniff on $p" "$r" '^x-content-type-options: nosniff'
done
has "index.html is revalidated" "$(get "$URL/")" '^cache-control: no-cache'
hasnt "404 in /assets/ is not cached" "$(get "$URL/assets/nope.js")" immutable

mock mode/ok; today=$(date -u +%F)
sleep 2   # TZ=UTC takes effect with the worker's first clock tick
for f in neo flr gst cme; do is "$f first" "$(header "$(get "$URL/api/nasa/$f")" x-cache-status)" MISS; done
is "launches first" "$(header "$(get "$URL/api/launches")" x-cache-status)" MISS
sent=$(mock log)
has "neo asks for today in UTC" "$sent" "/neo/rest/v1/feed\?start_date=$today&end_date=$today&api_key=$KEY "
has "launches URL" "$sent" 'GET ll\.thespacedevs\.com/2\.3\.0/launches/upcoming/\?limit=5&lsp__name=SpaceX '
for f in FLR GST CME; do has "DONKI $f URL" "$sent" "/DONKI/$f\?api_key=$KEY "; done
r=$(get "$URL/api/nasa/neo?api_key=x&start_date=1999-01-01&bust=$RANDOM" -H 'Cookie: s=1' -H 'Authorization: Bearer t' -H 'Cache-Control: no-cache')
is "client query is ignored" "$(header "$r" x-cache-status)" HIT
is "HEAD uses the cache" "$(header "$(curl -sSI "$URL/api/nasa/neo?x=1")" X-Cache-Status | tr -d '\r')" HIT
is "POST is refused" "$(status "$(get -X POST -d a=b "$URL/api/nasa/neo")")" 405
is "unknown feed" "$(status "$(get "$URL/api/planetary/apod")")" 404
is "5 feeds, 5 requests" "$(mock count)" 5
hasnt "no upstream cookies or CORS headers" "$r" '^(set-cookie|access-control|link|vary: \*)'
has "X-Fetched-At is set" "$r" '^x-fetched-at: .* GMT'

echo "# a failure without a good copy is remembered"
start --network "$ID" "${CA[@]}" -e "NASA_API_KEY=$KEY"; ERR=$C
for m in 500 429 403 redirect cut; do
    f=$(case $m in 500) echo nasa/apod;; 429) echo nasa/neo;; 403) echo nasa/flr;; redirect) echo nasa/gst;; cut) echo nasa/cme;; esac)
    mock "mode/$m"
    for _ in 1 2 3 4; do r=$(get "$URL/api/$f" 2>/dev/null || true); done
    is "$m: status" "$(status "$r")" 503
    is "$m: 4 page views, 1 request" "$(mock count)" 1
    hasnt "$m: no key in the answer" "$r" "$KEY"
done

mock mode/slow
start --network "$ID" "${CA[@]}" -e "NASA_API_KEY=$KEY"; ABORT=$C
curl -s -m 1 -o /dev/null "$URL/api/nasa/apod" || true
is "answer is kept when the first visitor leaves early" "$(status "$(get "$URL/api/nasa/apod")") $(mock count)" "200 1"

echo "# client headers do not reach the API"
mock mode/gzip
start --network "$ID" "${CA[@]}" -e "NASA_API_KEY=$KEY"; GZ=$C
r=$(get "$URL/api/nasa/neo" -H 'Cookie: s=1' -H 'Authorization: Bearer t' -H 'X-Forwarded-For: 192.0.2.7')
hasnt "cookie, auth, address" "$(mock log)" 'cookie|authorization|192\.0\.2\.7'
has "key blanked out in the body, also when compressed" "$r" 'api_key=REDACTED'

echo "# expiry and stale copies (short TTLs, hardened run mode)"
mock mode/ok
start --network "$ID" "${CA[@]}" "${SHORT[@]}" "${HARDENED[@]}" "${LIMITS[@]}" -e "NASA_API_KEY=$KEY"; STALE=$C
r=$(get "$URL/api/nasa/apod"); at=$(header "$r" x-fetched-at); body=$(tail -1 <<<"$r")
sleep 1
is "HIT keeps the fetch time" "$(header "$(get "$URL/api/nasa/apod")" x-fetched-at)" "$at"
for m in 500 429 hang; do
    sleep 4; mock "mode/$m"
    r=$(get "$URL/api/nasa/apod")
    is "$m: stale copy" "$(status "$r") $(header "$r" x-cache-status)" "200 STALE"
    is "$m: original fetch time" "$(header "$r" x-fetched-at)" "$at"
    is "$m: original body" "$(tail -1 <<<"$r")" "$body"
    is "$m: still marked stale from the cache" "$(header "$(get "$URL/api/nasa/apod")" x-cache-status)" STALE
    is "$m: 2 page views, 1 request" "$(mock count)" 1
done
sleep 4; docker stop -t 1 "$MOCK" >/dev/null
is "API and its DNS name gone: stale copy" "$(header "$(get "$URL/api/nasa/apod")" x-cache-status)" STALE
is "API gone, no copy" "$(status "$(get "$URL/api/launches")")" 503
docker start "$MOCK" >/dev/null; CTL=$(docker port "$MOCK" 8000 | head -1); mock mode/ok; sleep 4
is "recovers" "$(header "$(get "$URL/api/nasa/apod")" x-cache-status)" EXPIRED
sleep 4; mock mode/ok
seq 30 | xargs -P 30 -I{} curl -s -o /dev/null "$URL/api/nasa/apod"
is "30 visitors at once after expiry, 1 request" "$(mock count)" 1

echo "# upstream certificate is checked"
mock mode/ok
start --network "$ID" -e "NASA_API_KEY=$KEY"; TLS=$C
is "unknown CA is refused" "$(status "$(get "$URL/api/nasa/apod")") $(mock count)" "503 0"

echo "# starts without DNS or network, and with a broken key"
start --network "$ID" -v /dev/null:/etc/resolv.conf:ro -e "NASA_API_KEY=bad;key\"$KEY"; NODNS=$C
is "page works" "$(status "$(get "$URL/")")" 200
is "feed fails cleanly" "$(status "$(get "$URL/api/nasa/apod")")" 503

echo "# load at 32 MiB and 0.05 CPU"
URL=http://$(docker port "$MAIN" 80 | head -1)
seq 600 | xargs -P 20 -I{} curl -s -m 60 -o /dev/null -w '%{http_code}\n' "$URL/api/nasa/cme?{}" >"$TMP/codes"
is "600 cached answers" "$(sort "$TMP/codes" | uniq -c | xargs)" "600 200"
is "not restarted or killed" "$(docker inspect -f '{{.State.OOMKilled}} {{.State.Running}}' "$MAIN")" "false true"
for c in "$MAIN" "$STALE"; do
    echo "      memory now $(docker stats --no-stream --format '{{.MemUsage}}' "$c")," \
         "peak $(docker exec "$c" sh -c 'cat /sys/fs/cgroup/memory.peak /sys/fs/cgroup/memory/memory.max_usage_in_bytes 2>/dev/null') bytes"
done

echo "# the key is in no log"
for c in "$MAIN" "$ERR" "$ABORT" "$GZ" "$STALE" "$TLS" "$NODNS"; do
    logs=$(docker logs "$c" 2>&1)
    hasnt "logs of ${c::6}" "$logs" "$KEY"
done
has "failures are logged" "$(docker logs "$STALE" 2>&1)" 'feed=/apod status=200 cache=STALE .*upstream_status=504'

[ "$FAILED" = 0 ] && echo "all passed" || { echo "some tests FAILED"; exit 1; }
