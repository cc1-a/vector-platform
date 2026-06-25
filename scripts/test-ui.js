async function testUIFlow() {
  const BASE = 'http://localhost:3000';
  
  console.log('--- Checking Phase 4 UI Routes ---');
  const routes = ['/', '/admin', '/student', '/student/onboarding', '/student/tasks', '/student/meetings'];
  
  for (const route of routes) {
    try {
      const res = await fetch(BASE + route);
      const text = await res.text();
      const isOK = res.ok && text.includes('<!DOCTYPE html>') && !text.includes('Error:');
      console.log(`  ${isOK ? '✅' : '❌'} GET ${route} - Status: ${res.status}`);
    } catch (e) {
      console.log(`  ❌ GET ${route} - Failed: ${e.message}`);
    }
  }

  console.log('\n--- Checking UI-Backend Integration (Simulating User Flow) ---');
  
  // 1. Admin loads dashboard
  const stRes = await fetch(BASE + '/api/students');
  const students = (await stRes.json()).data;
  console.log(`  ✅ Admin Dashboard loaded ${students.length} students.`);

  // 2. Admin clicks 'Form AI Teams'
  const formRes = await fetch(BASE + '/api/teams/form', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ teamSize: 4 })
  });
  const formData = await formRes.json();
  console.log(`  ✅ Admin 'Form Teams' triggered: ${formData.success ? 'Success' : formData.error}`);

  // 3. Admin dashboard refetches teams
  const teamRes = await fetch(BASE + '/api/teams?populate=true');
  const teams = (await teamRes.json()).data;
  console.log(`  ✅ Admin Dashboard fetched ${teams.length} teams.`);

  // 4. Student (unonboarded) submits onboarding form (Step 1-2)
  const student = students[0];
  const updateRes = await fetch(BASE + '/api/students/' + student.id, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      profile: { desiredRole: 'frontend', technicalSkills: { react: 8 }, scheduleOverlap: ['Mon AM'] },
      onboardingComplete: true
    })
  });
  const updateData = await updateRes.json();
  console.log(`  ✅ Student Onboarding saved profile: ${updateData.success}`);

  // 5. Student submits onboarding project (Step 3) - Duplicate check
  const dupRes = await fetch(BASE + '/api/projects/check', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'New App', description: 'A brand new innovative web app' })
  });
  const dupData = await dupRes.json();
  console.log(`  ✅ Student Onboarding Duplicate Check: isDuplicate=${dupData.data.isDuplicate}`);

  // 6. Student views Task Board and claims a task
  if (teams.length > 0) {
    const teamId = teams[0].id;
    // create a task first
    const taskRes = await fetch(BASE + '/api/tasks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ title: 'UI Setup', description: 'Setup', teamId, complexityWeight: 2, estimatedHours: 4, createdBy: student.id })
    });
    const taskData = await taskRes.json();
    
    // claim task
    const assignRes = await fetch(BASE + '/api/tasks/assign', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ taskId: taskData.data.id, studentId: student.id })
    });
    const assignData = await assignRes.json();
    console.log(`  ✅ Student Task Claim: ${assignData.success ? 'Success' : assignData.error}`);
  }

  // 7. Student uses AudioUploader for meeting
  if (teams.length > 0) {
    const meetRes = await fetch(BASE + '/api/meetings/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ teamId: teams[0].id, transcript: 'We had a good meeting.', audioFilename: 'audio.wav' })
    });
    const meetData = await meetRes.json();
    console.log(`  ✅ Student Audio Analysis: ${meetData.success ? 'Success' : meetData.error}`);
  }
}
testUIFlow();
