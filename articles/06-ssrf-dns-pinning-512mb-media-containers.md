---
title: "Fixing DNS-Rebinding SSRF and 4 Traps in 512 MB Media Containers"
published: true
description: "Why validating a URL with getaddrinfo() before calling urlopen() still leaks private IPs, plus four real traps we hit running FFmpeg, Tesseract OCR, and Pillow in 512 MB containers."
tags: security, docker, python, mcp
---

Most tutorials for "safe URL fetching" in Python and Node give the same two-step recipe: parse the hostname, run `socket.getaddrinfo()` to reject loopback, RFC 1918, and `169.254.169.254` addresses, and then pass the original URL to `urllib` or `fetch()`.

While hardening three stateless media containers (FFmpeg 8.1, `pypdfium2` + Tesseract OCR, and Pillow 11.3) to run inside 512 MB memory caps on Apify Cloud, we wrote adversarial tests against that exact pattern. Two things broke immediately: DNS rebinding bypassed the check in milliseconds, and even after we fixed HTTP fetching, container-level traps (FFmpeg playlists, Docker `pipefail` exit code `141`, blank scanned PDF pages, and EXIF audit leaks) broke either security or unit economics.

Here are the five concrete bugs we hit and the exact guards running in production today.

## 1. Closing the SSRF TOCTOU gap with per-hop DNS pinning

If you validate a hostname in step 1 and hand the URL string to an HTTP client in step 2, the client performs a **second DNS lookup**. An attacker controlling a domain with `TTL=0` can return a public IP during validation and `169.254.169.254` or `127.0.0.1` on the actual socket connect.

The other common bypasses in naive validators are IPv4-mapped IPv6 addresses (`::ffff:127.0.0.1`), NAT64 translation prefixes (`64:ff9b::/96`), embedded credentials (`http://public.example@127.0.0.1/`), and unchecked HTTP `302` redirects pointing at internal hosts.

Our fix across all three Python containers removes the second DNS lookup completely:

1. Resolve the hostname once and validate every returned address (unwrapping `ipv4_mapped` and explicitly blocking `64:ff9b::/96`, loopback, private, link-local, multicast, reserved, and unspecified ranges).
2. Store `(host, port) -> pinned_ip` in a request-scoped map.
3. Subclass `http.client.HTTPConnection` and `HTTPSConnection` so `connect()` opens a raw TCP socket directly to `pinned_ip`, then verifies `sock.getpeername()` again before TLS handshake.
4. For HTTPS, wrap the pinned socket with `server_hostname=self.host` so SNI and certificate hostname verification still run against the original domain.
5. Re-run the full resolve-and-pin step inside `HTTPRedirectHandler.redirect_request()` on every hop, capped at 5 redirects.

```python
class _PinnedHTTPSConnection(http.client.HTTPSConnection):
    def __init__(self, host, port=None, *args, pinned_ips=None, **kwargs):
        self._pinned_ips = pinned_ips if pinned_ips is not None else {}
        super().__init__(host, port=port, *args, **kwargs)

    def connect(self) -> None:
        key = (self.host.strip("[]").rstrip(".").lower(), int(self.port))
        pinned_ip = self._pinned_ips.get(key)
        if not pinned_ip:
            raise ValueError(f"Refusing unpinned HTTPS connection to {self.host}:{self.port}")
        raw_sock = _connect_pinned_public_socket(
            pinned_ip, self.port, self.timeout, self.source_address
        )
        try:
            self.sock = self._context.wrap_socket(raw_sock, server_hostname=self.host)
        except Exception:
            raw_sock.close()
            raise
```

This adds roughly 60 lines of standard-library Python, requires zero third-party HTTP libraries, and closes DNS rebinding across both direct fetches and redirect chains.

## 2. FFmpeg playlist SSRF and Docker `pipefail` SIGPIPE (exit 141)

Fixing your Python downloader is not enough when you hand the downloaded file to `ffmpeg` or `ffprobe`. By default, FFmpeg supports playlist and manifest demuxers (`hls`, `applehttp`, `concat`, `dash`). An attacker can upload a tiny 200-byte `.mp4` that is actually an `#EXTM3U` or `ffconcat` text file referencing `http://169.254.169.254/...` or `file:///etc/passwd`, and FFmpeg will happily fetch it itself.

We locked FFmpeg down in four layers inside our 512 MB container:

- **Pre-exec header scan**: inspect the first 1,024 bytes of the downloaded file and reject `#extm3u`, `ffconcat`, `<mpd`, `<!doctype`, `<html`, `<svg`, `file://`, `http://`, and `https://` before `ffprobe` ever runs.
- **Strict protocol whitelist & demuxer blocklist**: pass `-protocol_whitelist file` to every invocation, block `hls`, `applehttp`, `concat`, `dash`, `sdp`, `rtsp`, `rtp`, and `tty` after probing, and run all subprocesses with `shell=False` and a 90-second timeout.
- **Metadata stripping and LGPL-only codecs**: pass `-map_metadata -1 -fflags +bitexact` to strip GPS coordinates and creator tags, and ship an official dynamically linked LGPLv2.1+ FFmpeg 8.1 build (VP9/Opus/MP3/WebP, verified at Docker build time to have neither `--enable-gpl` nor `--enable-nonfree`).
- **Hard resource caps**: 20 MB streaming download limit, 10-minute max duration (`MAX_DURATION_SEC = 600.0`), 15-second max GIF, and 30 max keyframes.

The build-time surprise was a classic shell bug. Inside our `Dockerfile` build check, we initially ran `ffmpeg -version | head -n 1` under `set -o pipefail`. Because `head -n 1` closes its stdin pipe immediately after the first line while `ffmpeg` is still writing build flags, `ffmpeg` exits with **SIGPIPE (exit code `141`)**, failing the container build even though the binary is healthy. Capturing the output into a variable fixed it cleanly:

```dockerfile
RUN ver="$(ffmpeg -version)" && printf '%s\n' "${ver%%$'\n'*}" \
    && conf="$(ffmpeg -buildconf)" \
    && ! grep -q -- '--enable-gpl' <<< "$conf" \
    && ! grep -q -- '--enable-nonfree' <<< "$conf"
```

## 3. Scanned PDF OCR without AGPL lock-in or charging for blank pages

Most Python PDF-to-Markdown examples reach for PyMuPDF (`fitz`) or cloud VLM APIs. If you need a self-contained container with clean permissive licensing and zero outbound API dependencies, **`pypdfium2` (Apache-2.0 / BSD-3-Clause) + local Tesseract OCR (`--psm 3` + OSD deskew)** runs comfortably in 512 MB RAM without AGPL obligations.

The trap shows up on messy real-world scans and per-page billing:

- High-DPI scans can blow past 512 MB if you render unbounded page bitmaps. We cap rendering at `DEFAULT_OCR_DPI = 180`, `OCR_MAX_PIXELS = 25_000_000`, `MAX_PDF_BYTES = 25 MB`, `MAX_STREAM_DECOMPRESSED_BYTES = 20 MB` (FlateDecode zip-bomb guard), and a hard `OCR_DOC_DEADLINE_SEC = 45.0` per document.
- OSD orientation detection (`tesseract --psm 0`) occasionally misclassifies sparse pages, so we only apply rotation when confidence meets `OSD_MIN_CONFIDENCE = 3.0`.
- Blank or near-empty scanned pages (separator sheets, faint scanner noise) should **never** trigger a billable page event. We require at least `MIN_BILLABLE_CHARS = 15` and `MIN_BILLABLE_ALNUM = 8` before marking a page as billable; blank or unreadable pages still appear in the structural output with `"billable": false` at `$0`.

## 4. Pillow WebP/AVIF + `srcset` EXIF stripping without leaking raw GPS

Stripping EXIF metadata in Pillow sounds trivial until you combine untrusted URLs, decompression bombs, and privacy audits:

- A 200 KB crafted PNG can decompress into hundreds of megabytes of RGBA pixels and OOM a 512 MB container. Setting `Image.MAX_IMAGE_PIXELS = 25_000_000` (alongside a 15 MB streaming download limit and `MAX_DIMENSION = 8192`) stops decompression bombs before pixel allocation.
- Simply omitting `exif=` on `img.save()` can still leave ICC/XMP chunks or ancillary metadata behind depending on format. Rebuilding a clean pixel buffer after `ImageOps.exif_transpose()` guarantees GPS, camera serials, and author tags are gone while preserving visual orientation.
- If your API returns an "EXIF audit" showing what was stripped, **never echo raw GPS coordinates, owner names, or camera serial numbers back into logs or dataset rows**. Our audit inspects IFD pointers (`0x8825` GPS, `0x8769` EXIF) and outputs counts and categories only (`gps_tags_stripped`, `camera_tags_stripped`), keeping the output PII-free by default.

## Summary of production guardrails across all three containers

| Container | Memory Cap | Input / Pixel Caps | Security & Cost Guards |
|---|---:|---|---|
| **FFmpeg 8.1 (LGPL)** | `512 MB` | `20 MB` download, `600s` max, `30` keyframes | Per-hop DNS pinning, `-protocol_whitelist file`, `#EXTM3U`/`ffconcat` header block, `-map_metadata -1` |
| **PDF + Tesseract OCR** | `512 MB` | `25 MB` PDF, `20 MB` FlateDecode, `25 MP` OCR, `45s` doc deadline | Per-hop DNS pinning, Apache-2.0 `pypdfium2`, zero charge on `<15 chars` / `<8 alnum` pages, Luhn PII redaction |
| **Pillow 11.3 WebP/AVIF** | `512 MB` | `15 MB` download, `25 MP` pixels, `50` images/batch, `6` `srcset` widths | Per-hop DNS pinning, pixel-rebuild EXIF/GPS strip, count-only metadata audit |

If you want to inspect the open-source local tools, n8n workflows, or test these cloud actors directly:

- **Open-source MIT repo (local stdio MCP server, benchmarks & 7 n8n workflows)**: [github.com/quantforge-data/quantforge-mcp-hub](https://github.com/quantforge-data/quantforge-mcp-hub)
- **Cloud media & OCR actors (FFmpeg, PDF OCR, WebP/AVIF)**: [apify.com/quantforge_data](https://apify.com/quantforge_data)
- **Live public telemetry & engineering notes**: [quantforge-hub.quantforge-data.workers.dev/lab](https://quantforge-hub.quantforge-data.workers.dev/lab?utm_source=devto_en&utm_campaign=art6_512mb_containers)

---
*Note: All code snippets, limits, and build errors above come directly from our live containers and automated tests. We use AI tools to help draft and organize these writeups, and verify the data and code ourselves.*
