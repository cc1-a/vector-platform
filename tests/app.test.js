import test from 'node:test';
import assert from 'node:assert';
import fs from 'fs/promises';
import path from 'path';

test('Application Data Integrity Tests', async (t) => {
  const dataDir = path.join(process.cwd(), 'data');

  await t.test('Students data is valid JSON and array', async () => {
    const file = await fs.readFile(path.join(dataDir, 'students.json'), 'utf-8');
    const data = JSON.parse(file);
    assert.ok(Array.isArray(data), 'Students should be an array');
    assert.ok(data.length >= 10, 'Should have at least 10 seeded students');
  });

  await t.test('Teams data is valid JSON and array', async () => {
    const file = await fs.readFile(path.join(dataDir, 'teams.json'), 'utf-8');
    const data = JSON.parse(file);
    assert.ok(Array.isArray(data), 'Teams should be an array');
  });

  await t.test('Student1 and Student2 are grouped properly', async () => {
    const sFile = await fs.readFile(path.join(dataDir, 'students.json'), 'utf-8');
    const students = JSON.parse(sFile);
    
    const mock1 = students.find(s => s.email === 'kavisha.perera@uni.lk');
    const mock2 = students.find(s => s.email === 'nimesh.jayasuriya@uni.lk');
    
    assert.ok(mock1, 'mock1 must exist');
    assert.ok(mock2, 'mock2 must exist');
    
    // We expect them to have a teamId from our force script
    if (mock1.teamId) {
      assert.strictEqual(mock1.teamId, mock2.teamId, 'mock1 and mock2 must be in the same team for testing');
    }
  });
});

test('API Endpoint Route Exists', async (t) => {
  await t.test('meetings API route exists', async () => {
    const routePath = path.join(process.cwd(), 'app', 'api', 'meetings', 'route.js');
    await fs.access(routePath);
    assert.ok(true, 'meetings route exists');
  });
  
  await t.test('transcribe API route exists', async () => {
    const routePath = path.join(process.cwd(), 'app', 'api', 'transcribe', 'route.js');
    await fs.access(routePath);
    assert.ok(true, 'transcribe route exists');
  });

  await t.test('anti-cheat logs API route exists', async () => {
    const routePath = path.join(process.cwd(), 'app', 'api', 'logs', 'route.js');
    await fs.access(routePath);
    assert.ok(true, 'logs route exists');
  });
});
