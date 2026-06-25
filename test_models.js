import { GoogleGenerativeAI } from '@google/generative-ai';

const genAI = new GoogleGenerativeAI(process.env.GOOGLE_AI_API_KEY || '');

async function runTest(modelName) {
  const model = genAI.getGenerativeModel({
    model: modelName,
    generationConfig: { responseMimeType: 'application/json' },
  });

  const systemInstruction = `You are an academic team formation evaluator for a university capstone project system. 
You will receive a proposed student team with their skills, roles, and availability. 
Evaluate whether this team is balanced and flag any critical issues.
Always respond with valid JSON only — no markdown, no explanation outside the JSON.`;

  const prompt = `Evaluate this capstone project team:

Team: {
  "id": "test-team-1",
  "memberIds": ["s1", "s2", "s3"],
  "skills": ["JavaScript", "Python", "Data Analysis"]
}

Faculty Requirements: {
  "minSize": 3,
  "maxSize": 5,
  "requiredSkills": ["Programming", "Design"]
}

Respond in this exact JSON format:
{
  "balanced": boolean,
  "score": number between 0 and 100,
  "skillGaps": ["array of missing critical role names, empty if none"],
  "scheduleRisk": "low" or "medium" or "high",
  "recommendation": "approve" or "flag" or "reject",
  "reason": "one sentence explanation of the evaluation"
}`;

  console.log(`\nTesting model: ${modelName}...`);
  const start = Date.now();
  try {
    const result = await model.generateContent([
      { text: systemInstruction },
      { text: prompt },
    ]);
    const responseText = result.response.text();
    const duration = Date.now() - start;
    console.log(`- Time: ${duration}ms`);
    console.log(`- Success! Response length: ${responseText.length} chars`);
    // verify valid JSON
    JSON.parse(responseText);
    console.log(`- JSON parsed successfully.`);
  } catch (err) {
    console.error(`- Error: ${err.message}`);
  }
}

async function main() {
  await runTest('gemini-2.0-flash-lite');
  await runTest('gemini-2.0-flash');
  await runTest('gemini-2.5-flash');
}

main();
