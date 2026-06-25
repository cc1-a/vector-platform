'use client';
import NavBar from '@/components/NavBar';
import AntiCheatEditor from '@/components/AntiCheatEditor';
import { useEffect, useState } from 'react';

export default function StudentEditorPage() {
  const [student, setStudent] = useState(null);
  const [teamId, setTeamId] = useState(null);

  useEffect(() => {
    // Read local auth cookie/storage to get username
    const authUser = localStorage.getItem('auth_user') || 'student1';

    // Fetch teamId
    fetch('/api/students')
      .then(res => res.json())
      .then(data => {
        let currentStudent = null;
        if (authUser.startsWith('student')) {
          const num = parseInt(authUser.replace('student', ''), 10) - 1;
          currentStudent = data.data[num];
        } else {
          currentStudent = data.data.find(s => s.id === authUser);
        }
        setStudent(currentStudent);
        if (currentStudent && currentStudent.teamId) {
          setTeamId(currentStudent.teamId);
        }
      });
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
      <NavBar role="student" user={student || { name: 'Loading...' }} />
      
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Work Environment</h1>
          <p className="text-slate-400 mt-1">Live Team Collaboration. All code edits are synced with your team.</p>
        </div>
        
        <div className="flex-1 h-[700px]">
          {teamId ? (
            <AntiCheatEditor studentId={student?.name || 'unknown'} teamId={teamId} taskId="task-demo-1" />
          ) : (
            <div className="flex items-center justify-center h-full text-slate-500">
              Loading team environment...
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
