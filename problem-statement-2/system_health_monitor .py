#!/usr/bin/env python3
"""
System Health Monitor
---------------------
Monitors CPU, memory, disk, and processes.
Alerts to console and a log file when thresholds are breached.

Usage:
    python system_health_monitor.py              # single check
    python system_health_monitor.py --watch 30  # check every 30 s
"""

import argparse
import datetime
import logging
import os
import sys

try:
    import psutil
except ImportError:
    print("[ERROR] psutil not found. Install it: pip install psutil")
    sys.exit(1)

# ── Configuration ─────────────────────────────────────────────────────────────
THRESHOLDS = {
    "cpu_percent":    80.0,   # %
    "memory_percent": 80.0,   # %
    "disk_percent":   85.0,   # %
    "top_proc_count": 5,      # show top N processes by CPU
}

LOG_FILE = "system_health.log"

# ── Logging setup ─────────────────────────────────────────────────────────────
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
    handlers=[
        logging.FileHandler(LOG_FILE),
        logging.StreamHandler(sys.stdout),
    ],
)
log = logging.getLogger("health")

SEPARATOR = "─" * 60


def _alert(metric: str, value: float, threshold: float, unit: str = "%"):
    msg = f"⚠  ALERT | {metric} = {value:.1f}{unit} (threshold: {threshold}{unit})"
    log.warning(msg)


def check_cpu() -> dict:
    # First call returns 0.0; use interval=1 for a real reading
    cpu = psutil.cpu_percent(interval=1)
    count = psutil.cpu_count()
    result = {"cpu_percent": cpu, "cpu_count": count, "alert": cpu > THRESHOLDS["cpu_percent"]}
    if result["alert"]:
        _alert("CPU Usage", cpu, THRESHOLDS["cpu_percent"])
    return result


def check_memory() -> dict:
    vm = psutil.virtual_memory()
    result = {
        "total_gb":   vm.total / 1e9,
        "used_gb":    vm.used / 1e9,
        "available_gb": vm.available / 1e9,
        "percent":    vm.percent,
        "alert":      vm.percent > THRESHOLDS["memory_percent"],
    }
    if result["alert"]:
        _alert("Memory Usage", vm.percent, THRESHOLDS["memory_percent"])
    return result


def check_disk(path: str = "/") -> dict:
    usage = psutil.disk_usage(path)
    result = {
        "path":       path,
        "total_gb":   usage.total / 1e9,
        "used_gb":    usage.used / 1e9,
        "free_gb":    usage.free / 1e9,
        "percent":    usage.percent,
        "alert":      usage.percent > THRESHOLDS["disk_percent"],
    }
    if result["alert"]:
        _alert(f"Disk Usage ({path})", usage.percent, THRESHOLDS["disk_percent"])
    return result


def check_processes() -> list:
    procs = []
    for p in psutil.process_iter(["pid", "name", "cpu_percent", "memory_percent", "status"]):
        try:
            procs.append(p.info)
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass
    # Second pass to get real CPU readings after the first 0.0 initialisation
    import time; time.sleep(0.2)
    for p in psutil.process_iter(["pid", "name", "cpu_percent", "memory_percent"]):
        try:
            for item in procs:
                if item["pid"] == p.pid:
                    item["cpu_percent"] = p.info["cpu_percent"]
        except (psutil.NoSuchProcess, psutil.AccessDenied):
            pass

    procs.sort(key=lambda x: x.get("cpu_percent") or 0, reverse=True)
    return procs[:THRESHOLDS["top_proc_count"]]


def print_report(cpu: dict, memory: dict, disk: dict, processes: list):
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    lines = [
        "",
        SEPARATOR,
        f"  SYSTEM HEALTH REPORT  —  {now}",
        SEPARATOR,
        "",
        f"  CPU",
        f"    Cores   : {cpu['cpu_count']}",
        f"    Usage   : {cpu['cpu_percent']:.1f}%  {'⚠  ALERT' if cpu['alert'] else '✓ OK'}",
        "",
        f"  MEMORY",
        f"    Total   : {memory['total_gb']:.2f} GB",
        f"    Used    : {memory['used_gb']:.2f} GB  ({memory['percent']:.1f}%)  {'⚠  ALERT' if memory['alert'] else '✓ OK'}",
        f"    Free    : {memory['available_gb']:.2f} GB",
        "",
        f"  DISK  ({disk['path']})",
        f"    Total   : {disk['total_gb']:.1f} GB",
        f"    Used    : {disk['used_gb']:.1f} GB  ({disk['percent']:.1f}%)  {'⚠  ALERT' if disk['alert'] else '✓ OK'}",
        f"    Free    : {disk['free_gb']:.1f} GB",
        "",
        f"  TOP {THRESHOLDS['top_proc_count']} PROCESSES (by CPU %)",
        f"    {'PID':<8} {'NAME':<22} {'CPU%':>6}  {'MEM%':>6}  STATUS",
        f"    {'─'*8} {'─'*22} {'─'*6}  {'─'*6}  {'─'*10}",
    ]
    for p in processes:
        lines.append(
            f"    {p['pid']:<8} {(p['name'] or '?')[:22]:<22} "
            f"{(p['cpu_percent'] or 0):>5.1f}%  "
            f"{(p['memory_percent'] or 0):>5.1f}%  "
            f"{p.get('status', '?')}"
        )
    lines += ["", SEPARATOR, ""]
    report = "\n".join(lines)
    log.info(report)


def run_check():
    cpu  = check_cpu()
    mem  = check_memory()
    disk = check_disk("/")
    procs = check_processes()
    print_report(cpu, mem, disk, procs)

    alerts = sum([cpu["alert"], mem["alert"], disk["alert"]])
    if alerts:
        log.warning(f"  {alerts} alert(s) triggered. Check {LOG_FILE} for details.")
    else:
        log.info("  All metrics within normal thresholds. ✓")


def main():
    parser = argparse.ArgumentParser(description="Linux System Health Monitor")
    parser.add_argument(
        "--watch", type=int, metavar="SECONDS", default=0,
        help="Repeat check every N seconds (0 = single run)"
    )
    args = parser.parse_args()

    if args.watch > 0:
        import time
        log.info(f"Watch mode: checking every {args.watch}s. Press Ctrl+C to stop.")
        while True:
            run_check()
            time.sleep(args.watch)
    else:
        run_check()


if __name__ == "__main__":
    main()
