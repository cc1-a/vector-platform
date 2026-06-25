'use client';
import NavBar from '@/components/NavBar';
import AntiCheatEditor from '@/components/AntiCheatEditor';
import { useEffect, useState } from 'react';

export default function StudentEditorPage() {
  const [studentId, setStudentId] = useState('unknown');

  useEffect(() => {
    // Read local auth cookie/storage to get username
    const authUser = localStorage.getItem('auth_user') || 'student1';
    setStudentId(authUser);
  }, []);

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col font-sans">
      <NavBar role="student" user={{ name: studentId }} />
      
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col gap-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Work Environment</h1>
          <p className="text-slate-400 mt-1">Complete your tasks here. Note: Pasting large blocks of text is monitored.</p>
        </div>
        
        <div className="flex-1 h-[700px]">
          <AntiCheatEditor studentId={studentId} taskId="task-demo-1" />
        </div>
      </main>
    </div>
  );
}
