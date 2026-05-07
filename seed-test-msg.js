const fs = require('fs');
const path = require('path');

const supportFile = path.join(__dirname, 'data/support.json');
const testData = {
  "test-user": [
    {
      "id": "test-1",
      "senderId": "test-user",
      "senderName": "Test User",
      "senderRole": "user",
      "text": "Hello, is anyone there?",
      "timestamp": new Date().toISOString(),
      "read": false
    }
  ]
};

fs.writeFileSync(supportFile, JSON.stringify(testData, null, 2));
console.log('Test message seeded.');
