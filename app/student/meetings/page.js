'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import NavBar from '@/components/NavBar';
import { toast } from 'react-hot-toast';

function StudentMeetingsContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const studentId = searchParams.get('id');

  const [student, setStudent] = useState(null);
  const [meetings, setMeetings] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  // We need to fetch meetings for this student's team.
  // We'll just filter them on the client since there's no dedicated meetings list API yet (we can use raw fetch or mock it for now, wait we don't have a GET /api/meetings. We can just add it quickly or mock).
  // Actually, let's just make a fetch to the JSON directly if it's public, or build a simple mock view of previous analysis.
  // Wait, I can just use AudioUploader which sends POST /api/meetings/analyze and returns the analysis.

  const fetchData = async () => {
    if (!studentId) return;
    setIsLoading(true);
    try {
      const stRes = await fetch('/api/students/' + studentId);
      const stData = await stRes.json();
      setStudent(stData.data);
    } catch (err) {
      console.error(err);
    }
    setIsLoading(false);
  };

  useEffect(() => {
    if (studentId) {
      fetchData();
    } else {
      router.replace('/student');
    }
  }, [studentId, router]);

  const handleAnalysisComplete = (data) => {
    toast.success('Analysis complete! Check your updated profile scores.', { duration: 4000 });
    setMeetings([{ ...data.meeting, aiAnalysis: data.aiAnalysis }, ...meetings]);
    fetchData(); // refresh student scores
  };

  if (isLoading) return <div className="min-h-screen bg-slate-950 flex justify-center items-center text-white">Loading...</div>;
  if (!student) return null;

  // Dynamically import AudioUploader to avoid SSR issues with MediaRecorder
  const AudioUploader = React.lazy(() => import('@/components/AudioUploader'));

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <NavBar role="student" user={student} />
      
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        <header>
          <h1 className="text-3xl font-bold text-white tracking-tight">Team Meetings</h1>
          <p className="text-slate-400 mt-1">Record meetings for AI soft-skill analysis.</p>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <Suspense fallback={<div className="p-6 bg-slate-900 rounded-xl text-white">Loading recorder...</div>}>
              <AudioUploader teamId={student.teamId} onAnalysisComplete={handleAnalysisComplete} />
            </Suspense>
          </div>

          <div className="space-y-6">
            <h2 className="text-xl font-bold text-white">Recent Analyses</h2>
            
            {meetings.length === 0 ? (
              <div className="bg-slate-900 border border-slate-800 rounded-xl p-8 text-center text-slate-500">
                No meeting analyses yet. Record a meeting to get started.
              </div>
            ) : (
              meetings.map(m => (
                <div key={m.id} className="bg-slate-800 rounded-xl border border-slate-700 p-6">
                  <div className="flex justify-between items-center mb-4 pb-4 border-b border-slate-700">
                    <span className="text-slate-300 text-sm font-medium">{new Date(m.analyzedAt).toLocaleString()}</span>
                    <span className={`px-2 py-1 text-xs rounded font-bold uppercase tracking-wider ${m.aiAnalysis.participationBalance === 'balanced' ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20' : 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/20'}`}>
                      {m.aiAnalysis.participationBalance}
                    </span>
                  </div>
                  
                  <p className="text-slate-300 text-sm mb-4 leading-relaxed">
                    {m.aiAnalysis.participationSummary}
                  </p>
                  
                  {m.aiAnalysis.flaggedIssues?.length > 0 && (
                    <div className="mt-4 bg-rose-500/10 border border-rose-500/20 rounded-lg p-3">
                      <h4 className="text-rose-400 text-xs font-bold uppercase tracking-wider mb-2">Flagged Issues</h4>
                      <ul className="list-disc pl-5 text-sm text-rose-300 space-y-1">
                        {m.aiAnalysis.flaggedIssues.map((issue, idx) => (
                          <li key={idx}>{issue}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      </main>
    </div>
  );
}

export default function StudentMeetings() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950"></div>}>
      <StudentMeetingsContent />
    </Suspense>
  );
}
