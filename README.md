# Heartbeat Monitoring System

A service monitoring system that detects when a service misses consecutive heartbeats and triggers alerts.

---

## Quick Start

### Run Tests
```bash
npm test
```

### Run Main Program
```bash
npm start
```

Or with custom parameters:
```bash
node main.js <json_file> <interval_seconds> <allowed_misses>
```

### Expected Output
Tests should show: `Total Tests Run: 4` and `ALL TESTS PASSED`

Main program should output JSON with alerts.

---

## Overview

This system tracks heartbeat events from services and determines when a service has missed too many expected heartbeats in a row. When the miss threshold is reached, an alert is triggered with the timestamp indicating when the failure occurred.

### Key Features

- Event Validation: Gracefully skips malformed events (missing fields, invalid timestamps)
- Chronological Sorting: Automatically sorts events per service by timestamp
- Alert Detection: Triggers alerts when services miss the configured number of heartbeats
- Multi-Service Support: Tracks multiple services independently
- ISO 8601 Support: Handles standard ISO timestamp format

## Setup

### Requirements

- Node.js 14 or higher
- npm (comes with Node.js)

### Installation

1. Navigate to the project directory
2. No dependencies need to be installed - this project uses only Node.js built-in modules

## Running the Solution

### Using npm Scripts

**Run tests:**
```bash
npm test
```

**Run main program:**
```bash
npm start
```

### Using Direct Commands

You can also run commands directly:

```bash
node main.js <json_file> <interval_seconds> <allowed_misses>
```

### Example

With default parameters (events.json, 60 seconds, 3 allowed misses):
```bash
npm start
```

With custom parameters:
```bash
node main.js events.json 30 2
```

### Input Format

The input JSON file should contain an array of heartbeat events:

```json
[
  {
    "service": "email",
    "timestamp": "2025-08-04T10:00:00Z"
  },
  {
    "service": "email",
    "timestamp": "2025-08-04T10:01:00Z"
  }
]
```

### Output Format

The program outputs a JSON array of alerts:

```json
[
  {
    "service": "email",
    "alert_at": "2025-08-04T10:06:00Z"
  }
]
```

## Running Tests

### Run All Tests

```bash
npm test
```

Should show: `Total Tests Run: 4` and `ALL TESTS PASSED`

## Test Cases Included

The test suite covers the 4 required scenarios:

1. **Working Alert Case**
   - Service misses exactly 3 heartbeats
   - Alert is triggered correctly

2. **Near-Miss Case**
   - Service misses only 2 heartbeats (below threshold)
   - No alert is triggered

3. **Unordered Events**
   - Events arrive out of chronological order
   - System correctly sorts them

4. **Malformed Events**
   - Events with missing fields (service or timestamp)
   - Events with invalid timestamp formats
   - System skips bad events gracefully

## Code Structure

### `main.js`

Functions:
- `parseEvents()` - Parses and validates JSON events, groups by service
- `detectAlerts()` - Analyzes heartbeat patterns and detects missed beats
- `loadAndProcess()` - Main orchestrator function that reads file and processes events

### `test_main.js`

- Test suite with 4 required test cases
- Covers all required scenarios from assignment
- Uses simple custom test framework

## How It Works

1. **Parse Events**: Read JSON file and validate each event
   - Skip events with missing service or timestamp fields
   - Skip events with invalid timestamp formats
   - Group valid events by service

2. **Sort Chronologically**: Sort events for each service by timestamp

3. **Detect Misses**: For each service:
   - Start from the first heartbeat
   - Calculate expected heartbeat times based on interval
   - Count consecutive missed heartbeats
   - When miss count reaches threshold, trigger alert

4. **Output Alerts**: Return list of alerts with service name and timestamp

## Example Walkthrough

Input: 60-second interval, allow 3 misses

```
Time    Event
10:00   Email service heartbeat #1
10:04   Email service heartbeat #2 (240 seconds later = 4 intervals)
```

Analysis:
- Expected at 10:01, 10:02, 10:03 → 3 misses
- Next expected at 10:04 → arrives on time
- Total consecutive misses = 3 → Alert triggered at 10:03

Output:
```json
[
  {
    "service": "email",
    "alert_at": "2025-08-04T10:03:00Z"
  }
]
```

## Notes

- The alert timestamp reflects when the threshold was crossed, not when the recovery heartbeat arrived
- Services are tracked independently
- The system can handle events from multiple services in a single JSON file
- No alert is triggered if a service sends heartbeats regularly without exceeding the miss threshold
