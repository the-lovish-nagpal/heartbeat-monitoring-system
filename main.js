const fs = require('fs');

// Parse events from JSON and group by service
// Skip any bad events (missing fields or bad timestamps)
function parseEvents(eventsData) {
  // Group events by service name
  const services = {};
  
  eventsData.forEach(event => {
    try {
      // Skip if not an object
      if (!event || typeof event !== 'object') {
        return;
      }
      
      // Skip if missing service or timestamp
      if (!event.service || !event.timestamp) {
        return;
      }
      
      // Parse the timestamp
      const timestamp = new Date(event.timestamp);
      
      // Skip if timestamp is invalid
      if (isNaN(timestamp.getTime())) {
        return;
      }
      
      const service = event.service;
      
      // Add event to the service's list
      if (!services[service]) {
        services[service] = [];
      }
      services[service].push({
        service: service,
        timestamp: timestamp
      });
      
    } catch (error) {
      // Skip any events that cause errors
      return;
    }
  });
  
  // Sort each service's events by time
  Object.keys(services).forEach(service => {
    services[service].sort((a, b) => a.timestamp - b.timestamp);
  });
  
  return services;
}

// Check each service for missed heartbeats
// If a service misses 'allowedMisses' in a row, trigger an alert
function detectAlerts(services, expectedIntervalSeconds, allowedMisses) {
  const alerts = [];
  // Convert seconds to milliseconds
  const interval = expectedIntervalSeconds * 1000;
  
  Object.keys(services).forEach(service => {
    const events = services[service];
    
    // Skip if no events for this service
    if (events.length === 0) {
      return;
    }
    
    // Start with the first heartbeat
    let lastHeartbeat = events[0].timestamp;
    let consecutiveMisses = 0;
    let eventIdx = 1;
    
    // Go through each event and check for gaps
    while (eventIdx < events.length) {
      const expectedTime = new Date(lastHeartbeat.getTime() + interval);
      const actualTime = events[eventIdx].timestamp;
      
      if (actualTime >= expectedTime) {
        // Found a heartbeat (might have a gap before it)
        const timeDiff = actualTime - lastHeartbeat;
        const intervalsPassed = timeDiff / interval;
        
        if (intervalsPassed > 1) {
          // There's a gap - count how many beats were missed
          consecutiveMisses = Math.floor(intervalsPassed) - 1;
        } else {
          // No gap - reset the counter
          consecutiveMisses = 0;
        }
        
        // If we've missed too many, trigger an alert
        if (consecutiveMisses >= allowedMisses) {
          const alertTime = new Date(lastHeartbeat.getTime() + (interval * allowedMisses));
          alerts.push({
            service: service,
            alert_at: alertTime.toISOString()
          });
          consecutiveMisses = 0; // Reset after alert
        }
        
        lastHeartbeat = actualTime;
        eventIdx++;
      } else {
        eventIdx++;
      }
    }
  });
  
  return alerts;
}

// Load JSON file and process all events
function loadAndProcess(jsonFile, expectedIntervalSeconds, allowedMisses) {
  try {
    // Read and parse the JSON file
    const data = fs.readFileSync(jsonFile, 'utf8');
    const eventsData = JSON.parse(data);
    
    // Make sure we have an array
    let events = Array.isArray(eventsData) ? eventsData : [eventsData];
    
    // Parse the events and group by service
    const services = parseEvents(events);
    
    // Find alerts based on missed heartbeats
    const alerts = detectAlerts(services, expectedIntervalSeconds, allowedMisses);
    
    return alerts;
    
  } catch (error) {
    console.error(`Error reading file: ${error.message}`);
    return [];
  }
}

// Run if called directly from command line
if (require.main === module) {
  const args = process.argv.slice(2);
  
  if (args.length === 0) {
    console.log('Usage: node main.js <json_file> <interval_seconds> <allowed_misses>');
    console.log('Example: node main.js events.json 60 3');
    process.exit(1);
  }
  
  const jsonFile = args[0];
  const interval = args.length > 1 ? parseInt(args[1]) : 60;
  const misses = args.length > 2 ? parseInt(args[2]) : 3;
  
  const alerts = loadAndProcess(jsonFile, interval, misses);
  
  // Print the alerts in JSON format
  console.log(JSON.stringify(alerts, null, 2));
  
  // Print a summary of what was found
  console.log('\n' + '='.repeat(70));
  console.log('PROCESSING SUMMARY');
  console.log('='.repeat(70));
  console.log(`File: ${jsonFile}`);
  console.log(`Interval: ${interval} seconds`);
  console.log(`Allowed Misses: ${misses}`);
  console.log(`Total Alerts Found: ${alerts.length}`);
  
  if (alerts.length > 0) {
    const services = [...new Set(alerts.map(a => a.service))].sort();
    console.log(`Services with Alerts: ${services.join(', ')}`);
  } else {
    console.log('No alerts triggered');
  }
  
  console.log('='.repeat(70) + '\n');
}

// Export functions for testing and external use
module.exports = { parseEvents, detectAlerts, loadAndProcess };
