"use client";

import React, { useState, useEffect } from 'react';
import { Clock, BookOpen, CheckCircle2, Circle, Plus, Trash2 } from 'lucide-react';

// --- Types ---
type Topic = {
  id: string;
  title: string;
  completed: boolean;
};

type Subject = {
  id: string;
  name: string;
  examDate: string; // ISO string format
  topics: Topic[];
};

// --- Main Application ---
export default function FinalsDashboard() {
  // Initial state populated with a sample subject for immediate visualization
  const [subjects, setSubjects] = useState<Subject[]>([
    {
      id: '1',
      name: 'Cyber Security Fundamentals',
      examDate: new Date(Date.now() + 86400000 * 3).toISOString(), // 3 days from now
      topics: [
        { id: 't1', title: 'Cryptography', completed: true },
        { id: 't2', title: 'Network Security', completed: false },
        { id: 't3', title: 'Threat Modeling', completed: false },
      ],
    },
  ]);

  const [newSubjectName, setNewSubjectName] = useState('');
  const [newExamDate, setNewExamDate] = useState('');
  const [newTopicInputs, setNewTopicInputs] = useState<Record<string, string>>({});
  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
  const [nextExamName, setNextExamName] = useState<string | null>(null);

  // --- Countdown Logic ---
  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date().getTime();
      
      // Find the closest upcoming exam
      const upcomingExams = subjects
        .map(s => ({ name: s.name, time: new Date(s.examDate).getTime() }))
        .filter(s => s.time > now)
        .sort((a, b) => a.time - b.time);

      if (upcomingExams.length > 0) {
        const nextExam = upcomingExams[0];
        setNextExamName(nextExam.name);
        
        const distance = nextExam.time - now;
        setTimeLeft({
          days: Math.floor(distance / (1000 * 60 * 60 * 24)),
          hours: Math.floor((distance % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60)),
          minutes: Math.floor((distance % (1000 * 60 * 60)) / (1000 * 60)),
          seconds: Math.floor((distance % (1000 * 60)) / 1000),
        });
      } else {
        setTimeLeft(null);
        setNextExamName(null);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [subjects]);

  // --- Handlers ---
  const addSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSubjectName || !newExamDate) return;
    
    setSubjects([...subjects, {
      id: Date.now().toString(),
      name: newSubjectName,
      examDate: new Date(newExamDate).toISOString(),
      topics: []
    }]);
    setNewSubjectName('');
    setNewExamDate('');
  };

  const deleteSubject = (id: string) => {
    setSubjects(subjects.filter(s => s.id !== id));
  };

  const addTopic = (subjectId: string, e: React.FormEvent) => {
    e.preventDefault();
    const topicTitle = newTopicInputs[subjectId];
    if (!topicTitle) return;

    setSubjects(subjects.map(sub => {
      if (sub.id === subjectId) {
        return {
          ...sub,
          topics: [...sub.topics, { id: Date.now().toString(), title: topicTitle, completed: false }]
        };
      }
      return sub;
    }));
    
    setNewTopicInputs({ ...newTopicInputs, [subjectId]: '' });
  };

  const toggleTopic = (subjectId: string, topicId: string) => {
    setSubjects(subjects.map(sub => {
      if (sub.id === subjectId) {
        return {
          ...sub,
          topics: sub.topics.map(t => t.id === topicId ? { ...t, completed: !t.completed } : t)
        };
      }
      return sub;
    }));
  };

  // --- Render Helpers ---
  const calculateProgress = (topics: Topic[]) => {
    if (topics.length === 0) return 0;
    const completed = topics.filter(t => t.completed).length;
    return Math.round((completed / topics.length) * 100);
  };

  return (
    <div className="min-h-screen bg-zinc-50 text-zinc-900 p-6 md:p-12 font-sans selection:bg-zinc-200">
      <div className="max-w-5xl mx-auto space-y-10">
        
        {/* Header & Next Exam Countdown */}
        <header className="space-y-6">
          <h1 className="text-3xl font-bold tracking-tight">Finals Dashboard.</h1>
          
          <div className="bg-zinc-900 text-zinc-50 rounded-2xl p-8 shadow-sm border border-zinc-800 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <p className="text-zinc-400 text-sm font-medium uppercase tracking-widest mb-1">Next Upcoming Exam</p>
              <h2 className="text-2xl font-semibold flex items-center gap-2">
                <Clock className="w-6 h-6 text-zinc-400" />
                {nextExamName || "No exams scheduled"}
              </h2>
            </div>
            
            {timeLeft ? (
              <div className="flex gap-4 text-center">
                {Object.entries(timeLeft).map(([unit, value]) => (
                  <div key={unit} className="flex flex-col bg-zinc-800 rounded-xl p-3 min-w-[72px]">
                    <span className="text-2xl font-bold tabular-nums">{value.toString().padStart(2, '0')}</span>
                    <span className="text-xs text-zinc-400 capitalize">{unit}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-zinc-400 italic">You're all clear!</div>
            )}
          </div>
        </header>

        {/* Add Subject Form */}
        <form onSubmit={addSubject} className="flex flex-col md:flex-row gap-4 bg-white p-4 rounded-xl border border-zinc-200 shadow-sm">
          <input 
            type="text" 
            placeholder="Course Name (e.g. Operating Systems)" 
            className="flex-1 bg-transparent border-none outline-none px-2 placeholder:text-zinc-400"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
          />
          <input 
            type="datetime-local" 
            className="bg-zinc-100 rounded-lg px-4 py-2 outline-none text-sm border-none focus:ring-2 focus:ring-zinc-900 transition-all"
            value={newExamDate}
            onChange={(e) => setNewExamDate(e.target.value)}
          />
          <button type="submit" className="bg-zinc-900 text-white px-6 py-2 rounded-lg font-medium hover:bg-zinc-800 transition-colors flex items-center gap-2 justify-center">
            <Plus className="w-4 h-4" /> Add Course
          </button>
        </form>

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {subjects.map(subject => {
            const progress = calculateProgress(subject.topics);
            
            return (
              <div key={subject.id} className="bg-white rounded-2xl p-6 border border-zinc-200 shadow-sm flex flex-col h-full">
                <div className="flex justify-between items-start mb-4">
                  <div>
                    <h3 className="text-xl font-semibold flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-zinc-400" />
                      {subject.name}
                    </h3>
                    <p className="text-sm text-zinc-500 mt-1">
                      {new Date(subject.examDate).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </p>
                  </div>
                  <button onClick={() => deleteSubject(subject.id)} className="text-zinc-400 hover:text-red-500 transition-colors">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                {/* Progress Bar */}
                <div className="mb-6 space-y-2">
                  <div className="flex justify-between text-sm font-medium">
                    <span>Syllabus Progress</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 w-full bg-zinc-100 rounded-full overflow-hidden">
                    <div 
                      className="h-full bg-zinc-900 transition-all duration-500 ease-out"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>

                {/* Topics List */}
                <div className="flex-1 space-y-3 overflow-y-auto max-h-64 mb-4 pr-2">
                  {subject.topics.map(topic => (
                    <div 
                      key={topic.id} 
                      onClick={() => toggleTopic(subject.id, topic.id)}
                      className="flex items-center gap-3 p-2 hover:bg-zinc-50 rounded-lg cursor-pointer transition-colors group"
                    >
                      {topic.completed ? 
                        <CheckCircle2 className="w-5 h-5 text-zinc-900" /> : 
                        <Circle className="w-5 h-5 text-zinc-300 group-hover:text-zinc-400 transition-colors" />
                      }
                      <span className={`${topic.completed ? 'text-zinc-400 line-through' : 'text-zinc-700'}`}>
                        {topic.title}
                      </span>
                    </div>
                  ))}
                  {subject.topics.length === 0 && <p className="text-sm text-zinc-400 italic px-2">No topics added yet.</p>}
                </div>

                {/* Add Topic Input */}
                <form onSubmit={(e) => addTopic(subject.id, e)} className="mt-auto relative">
                  <input
                    type="text"
                    placeholder="Add a syllabus topic..."
                    className="w-full bg-zinc-50 border border-zinc-200 rounded-lg py-2 pl-4 pr-10 text-sm outline-none focus:border-zinc-400 transition-colors"
                    value={newTopicInputs[subject.id] || ''}
                    onChange={(e) => setNewTopicInputs({...newTopicInputs, [subject.id]: e.target.value})}
                  />
                  <button type="submit" className="absolute right-2 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-900 transition-colors p-1">
                    <Plus className="w-4 h-4" />
                  </button>
                </form>
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
}