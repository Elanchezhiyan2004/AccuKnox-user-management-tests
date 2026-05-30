#!/usr/bin/env python3
"""
Application Health Checker
--------------------------
Checks the uptime and health of one or more web applications
by inspecting HTTP status codes and optional keyword presence.

Outputs a colour-coded console report and appends results to a log file.

Usage:
    python app_health_checker.py                         # check default targets
    python app_health_checker.py --url https://example.com --url https://api.example.com
    python app_health_checker.py --watch 60             # check every 60 s
    python app_health_checker.py --url https://example.com --keyword "Welcome"
"""

import argparse
import csv
import datetime
import json
import logging
import os
import sys
import time
import urllib.error
import urllib.request

# ── ANSI colour helpers ───────────────────────────────────────────────────────
GREEN  = "\033[92m"
YELLOW = "\033[93m"
RED    = "\033[91m"
CYAN   = "\033[96m"
RESET  = "\033[0m"
BOLD   = "\033[1m"

def green(s):  return f"{GREEN}{s}{RESET}"
def yellow(s): return f"{YELLOW}{s}{RESET}"
def red(s):    return f"{RED}{s}{RESET}"
def bold(s):   return f"{BOLD}{s}{RESET}"

# ── Default targets ───────────────────────────────────────────────────────────
DEFAULT_TARGETS = [
    {"url": "https://opensource-demo.orangehrmlive.com", "keyword": "OrangeHRM"},
    {"url": "https://httpstat.us/200",                   "keyword": None},
    {"url": "https://httpstat.us/503",                   "keyword": None},  # intentional DOWN
    {"url": "https://example.com",                       "keyword": "Example Domain"},
]

TIMEOUT_SECONDS = 10
LOG_FILE        = "app_health.log"
CSV_FILE        = "app_health_results.csv"
SEPARATOR       = "─" * 68

# ── Logging ───────────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(message)s",
    handlers=[
        logging.FileHandler(LOG_FILE),
    ],
)
log = logging.getLogger("health_checker")


# ── Core check function ───────────────────────────────────────────────────────
def check_app(url: str, keyword: str | None = None, timeout: int = TIMEOUT_SECONDS) -> dict:
    """
    Returns a dict with:
        url, status_code, response_time_ms,
        is_up (bool), reason (str), keyword_found (bool|None)
    """
    result = {
        "url":              url,
        "status_code":      None,
        "response_time_ms": None,
        "is_up":            False,
        "reason":           "",
        "keyword_found":    None,
        "timestamp":        datetime.datetime.now().isoformat(timespec="seconds"),
    }

    req = urllib.request.Request(
        url,
        headers={"User-Agent": "AppHealthChecker/1.0"},
    )

    t0 = time.monotonic()
    try:
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            elapsed_ms = (time.monotonic() - t0) * 1000
            body       = resp.read().decode("utf-8", errors="replace")
            code       = resp.status

            result["status_code"]      = code
            result["response_time_ms"] = round(elapsed_ms, 1)

            if 200 <= code < 400:
                result["is_up"]   = True
                result["reason"]  = f"HTTP {code} OK"
            else:
                result["is_up"]  = False
                result["reason"] = f"HTTP {code} (non-2xx/3xx)"

            if keyword is not None:
                found = keyword.lower() in body.lower()
                result["keyword_found"] = found
                if result["is_up"] and not found:
                    result["is_up"]  = False
                    result["reason"] = f"HTTP {code} but keyword '{keyword}' not found in body"

    except urllib.error.HTTPError as e:
        elapsed_ms = (time.monotonic() - t0) * 1000
        result["status_code"]      = e.code
        result["response_time_ms"] = round(elapsed_ms, 1)
        result["reason"]           = f"HTTP {e.code} {e.reason}"

    except urllib.error.URLError as e:
        result["reason"] = f"Connection error: {e.reason}"

    except TimeoutError:
        result["reason"] = f"Timed out after {timeout}s"

    except Exception as e:
        result["reason"] = f"Unexpected error: {e}"

    return result


# ── Reporting ─────────────────────────────────────────────────────────────────
def status_badge(r: dict) -> str:
    if r["is_up"]:
        return green("  UP  ")
    elif r["status_code"] is not None:
        return yellow(" WARN ")
    else:
        return red(" DOWN ")


def print_report(results: list[dict]):
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    print(f"\n{SEPARATOR}")
    print(bold(f"  APPLICATION HEALTH REPORT  —  {now}"))
    print(SEPARATOR)

    up_count   = sum(1 for r in results if r["is_up"])
    down_count = len(results) - up_count

    for r in results:
        badge   = status_badge(r)
        code    = f"  HTTP {r['status_code']}" if r['status_code'] else ""
        rtime   = f"  {r['response_time_ms']} ms" if r['response_time_ms'] is not None else ""
        kw_info = ""
        if r["keyword_found"] is True:
            kw_info = f"  {green('[keyword ✓]')}"
        elif r["keyword_found"] is False:
            kw_info = f"  {red('[keyword ✗]')}"

        print(f"\n  [{badge}]  {bold(r['url'])}")
        print(f"           Status : {r['reason']}{code}{rtime}{kw_info}")

    print(f"\n{SEPARATOR}")
    summary_colour = green if down_count == 0 else red
    print(f"  Summary: {green(str(up_count))} UP  |  {red(str(down_count))} DOWN  out of {len(results)} targets")
    print(f"{SEPARATOR}\n")

    # Log plain-text version
    log.info("HEALTH CHECK | up=%d down=%d | %s",
             up_count, down_count,
             " | ".join(f"{r['url']} {'UP' if r['is_up'] else 'DOWN'}" for r in results))


def write_csv(results: list[dict]):
    file_exists = os.path.isfile(CSV_FILE)
    with open(CSV_FILE, "a", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=results[0].keys())
        if not file_exists:
            writer.writeheader()
        writer.writerows(results)


# ── Entry point ───────────────────────────────────────────────────────────────
def build_targets(args) -> list[dict]:
    if args.url:
        return [{"url": u, "keyword": args.keyword} for u in args.url]
    return DEFAULT_TARGETS


def run_checks(targets: list[dict]):
    results = [check_app(t["url"], t.get("keyword")) for t in targets]
    print_report(results)
    write_csv(results)
    return results


def main():
    parser = argparse.ArgumentParser(description="Application Health Checker")
    parser.add_argument(
        "--url", action="append", metavar="URL",
        help="Target URL (repeat for multiple). Defaults to built-in targets."
    )
    parser.add_argument(
        "--keyword", default=None,
        help="Optional string that must appear in the response body to count as UP."
    )
    parser.add_argument(
        "--watch", type=int, metavar="SECONDS", default=0,
        help="Repeat checks every N seconds (0 = single run)."
    )
    parser.add_argument(
        "--timeout", type=int, default=TIMEOUT_SECONDS,
        help=f"Request timeout in seconds (default: {TIMEOUT_SECONDS})."
    )
    args = parser.parse_args()

    targets = build_targets(args)

    if args.watch > 0:
        print(f"Watch mode: checking every {args.watch}s. Press Ctrl+C to stop.")
        while True:
            run_checks(targets)
            time.sleep(args.watch)
    else:
        run_checks(targets)


if __name__ == "__main__":
    main()
