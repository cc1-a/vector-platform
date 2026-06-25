'use client';
import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import NavBar from '@/components/NavBar';
import { toast } from 'react-hot-toast';

function StudentOnboardingContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const studentId = searchParams.get('id');

  const [student, setStudent] = useState(null);
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    desiredRole: 'frontend',
    technicalSkills: { react: 0, node: 0, python: 0, figma: 0 },
    scheduleOverlap: [],
    projectTitle: '',
    projectDescription: ''
  });
  
  const [duplicateCheck, setDuplicateCheck] = useState(null);
  const [isChecking, setIsChecking] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (studentId) {
      fetch('/api/students/' + studentId)
        .then(r => r.json())
        .then(d => {
          setStudent(d.data);
          if (d.data?.profile) {
            setFormData(prev => ({
              ...prev,
              desiredRole: d.data.profile.desiredRole || 'frontend',
              technicalSkills: d.data.profile.technicalSkills || { react: 0, node: 0, python: 0, figma: 0 },
              scheduleOverlap: d.data.profile.scheduleOverlap || []
            }));
          }
        });
    }
  }, [studentId]);

  const handleSkillChange = (skill, value) => {
    setFormData(prev => ({
      ...prev,
      technicalSkills: { ...prev.technicalSkills, [skill]: parseInt(value) }
    }));
  };

  const handleScheduleToggle = (slot) => {
    setFormData(prev => {
      const exists = prev.scheduleOverlap.includes(slot);
      if (exists) {
        return { ...prev, scheduleOverlap: prev.scheduleOverlap.filter(s => s !== slot) };
      } else {
        return { ...prev, scheduleOverlap: [...prev.scheduleOverlap, slot] };
      }
    });
  };

  const checkProjectDuplicate = async () => {
    if (!formData.projectTitle || !formData.projectDescription) return;
    setIsChecking(true);
    try {
      const res = await fetch('/api/projects/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: formData.projectTitle, description: formData.projectDescription })
      });
      const data = await res.json();
      setDuplicateCheck(data.data);
    } catch (err) {
      console.error(err);
    }
    setIsChecking(false);
  };

  const handleSave = async () => {
    if (step === 3 && duplicateCheck?.isDuplicate) {
      toast.error('You cannot propose a duplicate project. Please modify it.');
      return;
    }
    
    setIsSaving(true);
    try {
      // 1. Save profile
      await fetch('/api/students/' + studentId, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: {
            desiredRole: formData.desiredRole,
            technicalSkills: formData.technicalSkills,
            scheduleOverlap: formData.scheduleOverlap
          },
          onboardingComplete: true
        })
      });

      // 2. Save project if provided
      if (formData.projectTitle && formData.projectDescription && !duplicateCheck?.isDuplicate) {
        await fetch('/api/projects', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            title: formData.projectTitle,
            description: formData.projectDescription,
            claimedBy: [studentId]
          })
        });
      }

      toast.success('Onboarding completed successfully!');
      router.push('/student?id=' + studentId);
    } catch (err) {
      toast.error('Error saving data');
    }
    setIsSaving(false);
  };

  if (!student) return <div className="min-h-screen bg-slate-950"></div>;

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col">
      <NavBar role="student" user={student} />
      
      <main className="flex-1 max-w-2xl w-full mx-auto px-4 py-12">
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h1 className="text-2xl font-bold text-white">Onboarding: Step {step} of 3</h1>
            <span className="text-sm font-medium text-indigo-400">{Math.round((step / 3) * 100)}% Completed</span>
          </div>
          <div className="w-full bg-slate-800 rounded-full h-2">
            <div className="bg-indigo-600 h-2 rounded-full transition-all duration-300" style={{ width: `${(step / 3) * 100}%` }}></div>
          </div>
        </div>

        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 shadow-xl">
          {step === 1 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-white mb-2">Role & Skills</h2>
              
              <div>
                <label className="block text-sm font-medium text-slate-300 mb-2">Desired Role</label>
                <select 
                  value={formData.desiredRole}
                  onChange={e => setFormData(prev => ({ ...prev, desiredRole: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-indigo-500 outline-none"
                >
                  <option value="frontend">Frontend Developer</option>
                  <option value="backend">Backend Developer</option>
                  <option value="fullstack">Fullstack Developer</option>
                  <option value="ml">Machine Learning Engineer</option>
                  <option value="ui">UI/UX Designer</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-300 mb-4">Self-Assess Technical Skills (0-10)</label>
                <div className="space-y-4">
                  {Object.keys(formData.technicalSkills).map(skill => (
                    <div key={skill} className="flex items-center gap-4">
                      <span className="w-20 text-sm font-medium text-slate-400 capitalize">{skill}</span>
                      <input 
                        type="range" min="0" max="10" 
                        value={formData.technicalSkills[skill]} 
                        onChange={e => handleSkillChange(skill, e.target.value)}
                        className="flex-1 accent-indigo-500"
                      />
                      <span className="w-8 text-right text-indigo-400 font-bold">{formData.technicalSkills[skill]}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-6 flex justify-end">
                <button 
                  onClick={() => setStep(2)}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-white mb-2">Schedule Availability</h2>
              <p className="text-sm text-slate-400 mb-6">Select the blocks where you are available for team meetings.</p>
              
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                {['Mon AM', 'Mon PM', 'Tue AM', 'Tue PM', 'Wed AM', 'Wed PM', 'Thu AM', 'Thu PM', 'Fri AM', 'Fri PM'].map(slot => (
                  <button
                    key={slot}
                    onClick={() => handleScheduleToggle(slot)}
                    className={`py-3 rounded-lg text-sm font-medium transition-all ${
                      formData.scheduleOverlap.includes(slot) 
                        ? 'bg-indigo-600 border border-indigo-500 text-white shadow-[0_0_10px_rgba(79,70,229,0.3)]' 
                        : 'bg-slate-800 border border-slate-700 text-slate-400 hover:border-slate-500'
                    }`}
                  >
                    {slot}
                  </button>
                ))}
              </div>

              <div className="pt-6 flex justify-between">
                <button 
                  onClick={() => setStep(1)}
                  className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg transition-colors"
                >
                  Back
                </button>
                <button 
                  onClick={() => setStep(3)}
                  className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg transition-colors"
                >
                  Next Step
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-6">
              <h2 className="text-xl font-bold text-white mb-2">Propose a Project (Optional)</h2>
              <p className="text-sm text-slate-400 mb-6">Have an idea? We'll check if it overlaps with existing proposals.</p>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Project Title</label>
                  <input 
                    type="text" 
                    value={formData.projectTitle}
                    onChange={e => { setFormData(prev => ({...prev, projectTitle: e.target.value})); setDuplicateCheck(null); }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-indigo-500 outline-none"
                    placeholder="E.g., Smart Campus Map"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-300 mb-1">Description</label>
                  <textarea 
                    value={formData.projectDescription}
                    onChange={e => { setFormData(prev => ({...prev, projectDescription: e.target.value})); setDuplicateCheck(null); }}
                    className="w-full bg-slate-800 border border-slate-700 rounded-lg p-3 text-white focus:border-indigo-500 outline-none h-32"
                    placeholder="Describe the core features and technologies..."
                  />
                </div>
                
                <button 
                  onClick={checkProjectDuplicate}
                  disabled={!formData.projectTitle || !formData.projectDescription || isChecking}
                  className="w-full py-2.5 bg-slate-800 border border-slate-700 hover:bg-slate-700 text-indigo-400 font-medium rounded-lg transition-colors disabled:opacity-50"
                >
                  {isChecking ? 'Scanning...' : 'Check Idea Uniqueness'}
                </button>
                
                {duplicateCheck && (
                  <div className={`p-4 rounded-lg border ${duplicateCheck.isDuplicate ? 'bg-rose-500/10 border-rose-500/30' : 'bg-emerald-500/10 border-emerald-500/30'}`}>
                    <div className="flex items-start gap-3">
                      <div className={`mt-0.5 ${duplicateCheck.isDuplicate ? 'text-rose-500' : 'text-emerald-500'}`}>
                        {duplicateCheck.isDuplicate ? '⚠️' : '✅'}
                      </div>
                      <div>
                        <h4 className={`text-sm font-bold ${duplicateCheck.isDuplicate ? 'text-rose-400' : 'text-emerald-400'}`}>
                          {duplicateCheck.message}
                        </h4>
                        {duplicateCheck.similarProjects?.length > 0 && (
                          <div className="mt-2 text-sm text-slate-300">
                            <strong>Closest Match:</strong> {duplicateCheck.similarProjects[0].title} ({duplicateCheck.similarProjects[0].similarityPercent}%)
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-6 flex justify-between">
                <button 
                  onClick={() => setStep(2)}
                  className="px-6 py-2.5 bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium rounded-lg transition-colors"
                >
                  Back
                </button>
                <button 
                  onClick={handleSave}
                  disabled={isSaving || (duplicateCheck?.isDuplicate)}
                  className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-medium rounded-lg transition-colors shadow-lg shadow-emerald-500/20"
                >
                  {isSaving ? 'Saving...' : 'Complete Onboarding'}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default function StudentOnboarding() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-slate-950"></div>}>
      <StudentOnboardingContent />
    </Suspense>
  );
}
