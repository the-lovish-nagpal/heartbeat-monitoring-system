const fs = require('fs');
const { parseEvents, detectAlerts, loadAndProcess } = require('./main');

// Simple test framework to run tests and track results
let totalTests = 0;
let passedTests = 0;
let failedTests = 0;

// Check if a condition is true, throw error if not
function assert(condition, message) {
  if (!condition) {
    throw new Error(`Assertion failed: ${message}`);
  }
}

// Run a single test
function test(testName, testFn) {
  totalTests++;
  try {
    testFn();
    console.log(`PASS: ${testName}`);
    passedTests++;
  } catch (error) {
    console.log(`FAIL: ${testName}`);
    console.log(`  Error: ${error.message}`);
    failedTests++;
  }
}

// Test cases from assignment requirements

// Test 1: Alert should trigger when service misses 3 heartbeats
test('Working alert case - Service misses 3 heartbeats and triggers alert', () => {
  const events = [
    { service: 'email', timestamp: '2025-08-04T10:00:00Z' },
    { service: 'email', timestamp: '2025-08-04T10:04:00Z' }
  ];
  
  const services = parseEvents(events);
  const alerts = detectAlerts(services, 60, 3);
  
  assert(alerts.length === 1, 'Should have 1 alert');
  assert(alerts[0].service === 'email', 'Alert should be for email service');
});

// Test 2: No alert if only 2 heartbeats are missed
test('Near-miss case - Service misses only 2 heartbeats (no alert)', () => {
  const events = [
    { service: 'database', timestamp: '2025-08-04T10:00:00Z' },
    { service: 'database', timestamp: '2025-08-04T10:03:00Z' }
  ];
  
  const services = parseEvents(events);
  const alerts = detectAlerts(services, 60, 3);
  
  assert(alerts.length === 0, 'Should have no alerts for only 2 missed heartbeats');
});

// Test 3: Out-of-order events should be sorted correctly
test('Unordered input - Events arrive out of chronological order', () => {
  const events = [
    { service: 'api', timestamp: '2025-08-04T10:04:00Z' },
    { service: 'api', timestamp: '2025-08-04T10:00:00Z' },
    { service: 'api', timestamp: '2025-08-04T10:02:00Z' }
  ];
  
  const services = parseEvents(events);
  
  assert(services['api'].length === 3, 'Should have 3 events');
  // Check that events are sorted in time order
  const times = services['api'].map(e => e.timestamp.getTime());
  assert(times[0] < times[1] && times[1] < times[2], 'Events should be sorted chronologically');
});

// Test 4: Bad data should be skipped gracefully
test('Malformed event - Missing fields and invalid timestamps', () => {
  const events = [
    { service: 'email', timestamp: '2025-08-04T10:00:00Z' },
    { timestamp: '2025-08-04T10:01:00Z' }, // Missing service field
    { service: 'email' }, // Missing timestamp field
    { service: 'email', timestamp: 'not-a-valid-timestamp' }, // Invalid timestamp
    { service: 'email', timestamp: '2025-08-04T10:02:00Z' }
  ];
  
  const services = parseEvents(events);
  
  // Should skip bad events and keep only valid ones
  assert(services['email'].length === 2, 'Should skip 3 malformed events and keep 2 valid ones');
});

// Print test results summary
console.log('\n' + '='.repeat(70));
console.log('TEST SUMMARY');
console.log('='.repeat(70));
console.log(`Total Tests Run: ${totalTests}`);
console.log(`Passed: ${passedTests}`);
console.log(`Failed: ${failedTests}`);

if (failedTests === 0) {
  console.log('\nALL TESTS PASSED - Ready for submission!');
} else {
  console.log('\nSOME TESTS FAILED - Review errors above');
}

console.log('='.repeat(70) + '\n');

process.exit(failedTests > 0 ? 1 : 0);
