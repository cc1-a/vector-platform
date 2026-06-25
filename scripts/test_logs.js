async function test() {
  const req = await fetch('http://localhost:3000/api/logs', {
    method: 'POST',
    body: JSON.stringify({ studentId: 'student1', taskId: 'task1', details: 'pasted text', flagged: true }),
    headers: { 'Content-Type': 'application/json' }
  });
  console.log(await req.json());
}
test();
