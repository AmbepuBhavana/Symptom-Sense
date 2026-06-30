const http = require('http');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

// Launch the backend server
const serverProcess = spawn('node', ['server.js'], {
  cwd: __dirname,
  env: { ...process.env, PORT: '5001' } // Force port 5001 for test isolation but inherit MONGO_URI from .env
});

let serverLogs = '';
serverProcess.stdout.on('data', (data) => {
  serverLogs += data.toString();
  console.log('[Server stdout]:', data.toString().trim());
});

serverProcess.stderr.on('data', (data) => {
  console.error('[Server stderr]:', data.toString().trim());
});

function cleanup() {
  console.log('Stopping test server...');
  serverProcess.kill();
  process.exit(0);
}

// Wait for server to boot (give enough time for database connect/timeout)
setTimeout(() => {
  console.log('--- Commencing Integration Tests ---');
  runTests();
}, 6000);

const request = (method, path, body, token = null) => {
  return new Promise((resolve, reject) => {
    const dataStr = body ? JSON.stringify(body) : '';
    const options = {
      hostname: 'localhost',
      port: 5001,
      path: path,
      method: method,
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(dataStr)
      }
    };

    if (token) {
      options.headers['Authorization'] = `Bearer ${token}`;
    }

    const req = http.request(options, (res) => {
      let responseBody = '';
      res.on('data', (chunk) => {
        responseBody += chunk;
      });
      res.on('end', () => {
        resolve({
          statusCode: res.statusCode,
          body: responseBody ? JSON.parse(responseBody) : {}
        });
      });
    });

    req.on('error', (err) => {
      reject(err);
    });

    if (dataStr) {
      req.write(dataStr);
    }
    req.end();
  });
};

async function runTests() {
  try {
    // 1. Health check
    console.log('Testing /health...');
    const health = await request('GET', '/health');
    console.log('Health Response status:', health.statusCode, health.body);
    if (health.statusCode !== 200) throw new Error('Health check failed');

    // 2. Register user
    console.log('Testing User Registration...');
    const registerBody = {
      name: 'Verification Bot',
      email: `testbot-${Date.now()}@symptomsense.com`,
      password: 'password123',
      age: 35,
      gender: 'other'
    };
    const regRes = await request('POST', '/api/auth/register', registerBody);
    console.log('Registration status:', regRes.statusCode);
    if (regRes.statusCode !== 200) {
      console.error('Registration failed:', regRes.body);
      throw new Error('Registration failed');
    }
    const token = regRes.body.token;
    console.log('Authentication Token Acquired.');

    // 3. Analyze symptoms (Fallback Mode check)
    console.log('Testing Symptom Analysis (fallback mode)...');
    const analyzeBody = {
      symptoms: 'I have a constant headache and fever',
      language: 'English',
      age: 35,
      gender: 'other'
    };
    const analyzeRes = await request('POST', '/api/analyze', analyzeBody, token);
    console.log('Analyze Response status:', analyzeRes.statusCode);
    if (analyzeRes.statusCode !== 200) {
      console.error('Analysis failed:', analyzeRes.body);
      throw new Error('Analysis failed');
    }
    console.log('AI Result:', JSON.stringify(analyzeRes.body.aiResult, null, 2));
    console.log('Used Fallback flag:', analyzeRes.body.usedFallback);

    // 3.5. Test Symptom Chat Fallback (Tips)
    console.log('Testing Symptom Chat Fallback with "tips" query...');
    const chatBody = {
      messages: [
        { role: 'user', content: 'tips' }
      ],
      language: 'English',
      age: 35,
      gender: 'other'
    };
    const chatRes = await request('POST', '/api/chat', chatBody, token);
    console.log('Chat Response status:', chatRes.statusCode);
    if (chatRes.statusCode !== 200) {
      console.error('Chat failed:', chatRes.body);
      throw new Error('Chat failed');
    }
    console.log('Chat Reply:', chatRes.body.reply);
    if (!chatRes.body.reply.includes('general wellness tips') && !chatRes.body.reply.includes('Stay Hydrated')) {
      throw new Error('Chat fallback tips response was incorrect or did not contain wellness tips');
    }
    console.log('Chat Fallback Tips test passed.');

    // 4. Retrieve History
    console.log('Testing History Logs Retrieval...');
    const historyRes = await request('GET', '/api/history', null, token);
    console.log('History status:', historyRes.statusCode);
    console.log('History items found:', historyRes.body.length);
    if (historyRes.statusCode !== 200 || historyRes.body.length === 0) {
      throw new Error('History retrieval failed');
    }

    console.log('\n=======================================');
    console.log('   Verification Completed Successfully! ');
    console.log('=======================================');

  } catch (error) {
    console.error('Test script failed:', error);
  } finally {
    cleanup();
  }
}
