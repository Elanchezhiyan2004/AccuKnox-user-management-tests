# Problem Statement 2 — Linux DevOps Scripts

> **AccuKnox QA Trainee Practical Assessment**  
> Two objectives chosen: **Objective 1** (System Health Monitor) + **Objective 4** (Application Health Checker)

---

## Scripts Overview

| File | Objective | Language |
|---|---|---|
| `system_health_monitor.py` | #1 — System Health Monitoring | Python |
| `app_health_checker.py` | #4 — Application Health Checker | Python |

---

## Prerequisites

- Python 3.10 or later
- pip

```bash
python3 --version   # should be 3.10+
pip --version
```

---

## Setup

```bash
# Install dependencies (only needed for system_health_monitor.py)
pip install -r requirements.txt
```

`app_health_checker.py` uses Python's standard library only — no install needed.

---

## Script 1 — System Health Monitor (`system_health_monitor.py`)

### What it does
- Checks **CPU usage**, **memory usage**, **disk space**, and **top 5 running processes**
- If any metric exceeds its threshold → prints a `⚠ ALERT` to the console and writes it to `system_health.log`
- Supports a **watch mode** to keep checking on an interval

### Thresholds (configurable at top of file)

| Metric | Default Alert Threshold |
|---|---|
| CPU usage | > 80% |
| Memory usage | > 80% |
| Disk usage | > 85% |

### Usage

```bash
# Single check
python3 system_health_monitor.py

# Continuous — check every 30 seconds
python3 system_health_monitor.py --watch 30
```

### Sample Output

```
────────────────────────────────────────────────────────────
  SYSTEM HEALTH REPORT  —  2026-05-30 09:00:00
────────────────────────────────────────────────────────────

  CPU
    Cores   : 4
    Usage   : 23.5%  ✓ OK

  MEMORY
    Total   : 16.00 GB
    Used    : 8.12 GB  (50.8%)  ✓ OK
    Free    : 7.88 GB

  DISK  (/)
    Total   : 500.0 GB
    Used    : 210.3 GB  (42.1%)  ✓ OK
    Free    : 289.7 GB

  TOP 5 PROCESSES (by CPU %)
    PID      NAME                     CPU%    MEM%  STATUS
    ──────── ────────────────────── ──────  ──────  ──────────
    1234     python3                  12.4%    1.2%  running
    ...

────────────────────────────────────────────────────────────
  All metrics within normal thresholds. ✓
```

When a threshold is breached:
```
2026-05-30 09:00:00 [WARNING] ⚠  ALERT | CPU Usage = 91.3% (threshold: 80%)
```

Alerts are also written to **`system_health.log`** in the working directory.

---

## Script 2 — Application Health Checker (`app_health_checker.py`)

### What it does
- Sends an HTTP request to one or more application URLs
- Reads the **HTTP status code** to determine if the app is `UP` or `DOWN`
- Optionally checks for a **keyword** in the response body for deeper validation
- Outputs a colour-coded report to the console
- Appends all results to **`app_health_results.csv`** for historical tracking
- Supports **watch mode** for continuous monitoring

### Status logic

| Condition | Status |
|---|---|
| HTTP 2xx or 3xx | ✅ UP |
| HTTP 4xx / 5xx | ⚠ WARN / DOWN |
| Connection refused / timeout | ❌ DOWN |
| HTTP 2xx but keyword not found | ❌ DOWN |

### Usage

```bash
# Check the default set of targets (includes OrangeHRM demo)
python3 app_health_checker.py

# Check a specific URL
python3 app_health_checker.py --url https://your-app.com

# Check multiple URLs
python3 app_health_checker.py \
  --url https://app1.example.com \
  --url https://app2.example.com

# Check URL and verify a keyword appears in the response body
python3 app_health_checker.py --url https://your-app.com --keyword "Welcome"

# Continuous monitoring — check every 60 seconds
python3 app_health_checker.py --watch 60

# Custom request timeout
python3 app_health_checker.py --url https://slow-api.example.com --timeout 30
```

### Sample Output

```
────────────────────────────────────────────────────────────────────
  APPLICATION HEALTH REPORT  —  2026-05-30 09:00:00
────────────────────────────────────────────────────────────────────

  [  UP  ]  https://opensource-demo.orangehrmlive.com
             Status : HTTP 200 OK  312.4 ms  [keyword ✓]

  [ DOWN ]  https://httpstat.us/503
             Status : HTTP 503 Service Unavailable  58.2 ms

────────────────────────────────────────────────────────────────────
  Summary: 1 UP  |  1 DOWN  out of 2 targets
────────────────────────────────────────────────────────────────────
```

Results are appended to **`app_health_results.csv`** after every run.

---

## File Structure

```
problem-statement-2/
├── system_health_monitor.py   ← Objective 1
├── app_health_checker.py      ← Objective 4
├── requirements.txt
└── README.md
```

---

## Logs & Output Files

| File | Created by | Purpose |
|---|---|---|
| `system_health.log` | system_health_monitor.py | Full check history + alerts |
| `app_health_results.csv` | app_health_checker.py | Per-run results with timestamps |
