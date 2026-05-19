"use client";

import React, { useState, useEffect } from 'react';
import { Clock, BookOpen, CheckCircle2, Circle, Plus, Trash2, Edit2, Save, X, Move } from 'lucide-react';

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

type DraggedTopicState = {
  subjectId: string;
  topicIndex: number;
} | null;

// --- Main Application ---
export default function FinalsDashboard() {
  const [isMounted, setIsMounted] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [newSubjectName, setNewSubjectName] = useState('');
  const [newExamDate, setNewExamDate] = useState('');
  const [newTopicInputs, setNewTopicInputs] = useState<Record<string, string>>({});
  
  // Edit State
  const [editingSubjectId, setEditingSubjectId] = useState<string | null>(null);
  const [editSubjectName, setEditSubjectName] = useState('');
  const [editExamDate, setEditExamDate] = useState('');

  // Drag and Drop State
  const [draggingTopicInfo, setDraggingTopicInfo] = useState<DraggedTopicState>(null);

  const [timeLeft, setTimeLeft] = useState<{ days: number; hours: number; minutes: number; seconds: number } | null>(null);
  const [nextExamName, setNextExamName] = useState<string | null>(null);

  // --- Load & Save Data ---
  useEffect(() => {
    setIsMounted(true);
    const savedData = localStorage.getItem('finals-dashboard-data');
    if (savedData) {
      try {
        setSubjects(JSON.parse(savedData));
      } catch (e) {
        console.error("Failed to parse saved data");
      }
    }
  }, []);

  useEffect(() => {
    if (isMounted) {
      localStorage.setItem('finals-dashboard-data', JSON.stringify(subjects));
    }
  }, [subjects, isMounted]);

  // --- Countdown Logic ---
  useEffect(() => {
    if (!isMounted) return;

    const timer = setInterval(() => {
      const now = new Date().getTime();
      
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
  }, [subjects, isMounted]);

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

  const startEditing = (subject: Subject) => {
    setEditingSubjectId(subject.id);
    setEditSubjectName(subject.name);
    const localDate = new Date(subject.examDate);
    const tzOffset = localDate.getTimezoneOffset() * 60000;
    const localIso = new Date(localDate.getTime() - tzOffset).toISOString().slice(0, 16);
    setEditExamDate(localIso);
  };

  const saveEdit = (id: string) => {
    if (!editSubjectName || !editExamDate) return;
    setSubjects(subjects.map(s => 
      s.id === id 
        ? { ...s, name: editSubjectName, examDate: new Date(editExamDate).toISOString() } 
        : s
    ));
    setEditingSubjectId(null);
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

  const deleteTopic = (subjectId: string, topicId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSubjects(subjects.map(sub => {
      if (sub.id === subjectId) {
        return { ...sub, topics: sub.topics.filter(t => t.id !== topicId) };
      }
      return sub;
    }));
  };

  // --- Drag & Drop Handlers ---
  const handleDragStart = (subjectId: string, index: number) => {
    setDraggingTopicInfo({ subjectId, topicIndex: index });
  };

  const handleDragOver = (e: React.DragEvent, subjectId: string, hoverIndex: number) => {
    e.preventDefault(); // Required to allow dropping
    if (!draggingTopicInfo) return;
    
    // Ensure we are dropping within the same course/subject card
    if (draggingTopicInfo.subjectId !== subjectId) return;
    if (draggingTopicInfo.topicIndex === hoverIndex) return;

    // Rearrange array logic
    setSubjects(prevSubjects => {
      return prevSubjects.map(sub => {
        if (sub.id === subjectId) {
          const reorderedTopics = [...sub.topics];
          const [draggedItem] = reorderedTopics.splice(draggingTopicInfo.topicIndex, 1);
          reorderedTopics.splice(hoverIndex, 0, draggedItem);
          return { ...sub, topics: reorderedTopics };
        }
        return sub;
      });
    });

    // Update index trace to prevent visual stuttering
    setDraggingTopicInfo({ subjectId, topicIndex: hoverIndex });
  };

  const handleDragEnd = () => {
    setDraggingTopicInfo(null);
  };

  // --- Render Helpers ---
  const calculateProgress = (topics: Topic[]) => {
    if (topics.length === 0) return 0;
    const completed = topics.filter(t => t.completed).length;
    return Math.round((completed / topics.length) * 100);
  };

  if (!isMounted) return null;

  return (
    <div className="min-h-screen bg-[#241714] text-[#fcf6f4] p-6 md:p-12 font-sans selection:bg-[#c27c65] selection:text-white">
      <div className="max-w-5xl mx-auto space-y-10">
        
        {/* Header & Next Exam Countdown */}
        <header className="space-y-6">
          <h1 className="text-3xl font-bold tracking-tight text-[#fcf6f4]">Study Dashboard.</h1>
          
          <div className="bg-[#1a100e] text-[#fcf6f4] rounded-2xl p-8 shadow-xl border border-[#3d2924] flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <p className="text-[#cca99f] text-sm font-medium uppercase tracking-widest mb-1">Next Upcoming Exam</p>
              <h2 className="text-2xl font-semibold flex items-center gap-2">
                <Clock className="w-6 h-6 text-[#c27c65]" />
                {nextExamName || "No exams scheduled"}
              </h2>
            </div>
            
            {timeLeft ? (
              <div className="flex gap-4 text-center">
                {Object.entries(timeLeft).map(([unit, value]) => (
                  <div key={unit} className="flex flex-col bg-[#2e1f1b] border border-[#4a3833] rounded-xl p-3 min-w-[72px]">
                    <span className="text-2xl font-bold tabular-nums text-[#fcf6f4]">{value.toString().padStart(2, '0')}</span>
                    <span className="text-xs text-[#cca99f] capitalize">{unit}</span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-[#cca99f] italic">You're all clear!</div>
            )}
          </div>
        </header>

        {/* Add Subject Form */}
        <form onSubmit={addSubject} className="flex flex-col md:flex-row gap-4 bg-[#332521] p-4 rounded-xl border border-[#4a3833] shadow-md">
          <input 
            type="text" 
            placeholder="Course Name (e.g. Operating Systems)" 
            className="flex-1 bg-transparent border-none outline-none px-2 placeholder:text-[#8c6b61] text-[#fcf6f4]"
            value={newSubjectName}
            onChange={(e) => setNewSubjectName(e.target.value)}
          />
          <input 
            type="datetime-local" 
            className="bg-[#241714] text-[#fcf6f4] rounded-lg px-4 py-2 outline-none text-sm border border-[#4a3833] focus:border-[#c27c65] transition-all"
            value={newExamDate}
            onChange={(e) => setNewExamDate(e.target.value)}
          />
          <button type="submit" className="bg-[#c27c65] text-[#1a100e] px-6 py-2 rounded-lg font-bold hover:bg-[#a8654f] transition-colors flex items-center gap-2 justify-center shadow-md">
            <Plus className="w-4 h-4" /> Add Course
          </button>
        </form>

        {/* Subjects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {subjects.map(subject => {
            const progress = calculateProgress(subject.topics);
            const isEditing = editingSubjectId === subject.id;
            
            return (
              <div key={subject.id} className="bg-[#332521] rounded-2xl p-6 border border-[#4a3833] shadow-lg flex flex-col h-full">
                
                {/* Course Header (View/Edit) */}
                <div className="flex justify-between items-start mb-6">
                  {isEditing ? (
                    <div className="flex-1 space-y-3 mr-4">
                      <input 
                        type="text"
                        className="w-full bg-[#1f1411] text-[#fcf6f4] px-3 py-2 rounded border border-[#4a3833] outline-none focus:border-[#c27c65]"
                        value={editSubjectName}
                        onChange={(e) => setEditSubjectName(e.target.value)}
                      />
                      <input 
                        type="datetime-local"
                        className="w-full bg-[#1f1411] text-[#fcf6f4] px-3 py-2 rounded border border-[#4a3833] outline-none focus:border-[#c27c65] text-sm"
                        value={editExamDate}
                        onChange={(e) => setEditExamDate(e.target.value)}
                      />
                    </div>
                  ) : (
                    <div className="pr-4">
                      <h3 className="text-xl font-semibold flex items-center gap-2 text-[#fcf6f4]">
                        <BookOpen className="w-5 h-5 text-[#c27c65]" />
                        {subject.name}
                      </h3>
                      <p className="text-sm text-[#cca99f] mt-1">
                        {new Date(subject.examDate).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                      </p>
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    {isEditing ? (
                      <>
                        <button onClick={() => saveEdit(subject.id)} className="text-[#c27c65] hover:text-[#fcf6f4] transition-colors p-1 bg-[#1f1411] rounded">
                          <Save className="w-4 h-4" />
                        </button>
                        <button onClick={() => setEditingSubjectId(null)} className="text-[#cca99f] hover:text-[#fcf6f4] transition-colors p-1 bg-[#1f1411] rounded">
                          <X className="w-4 h-4" />
                        </button>
                      </>
                    ) : (
                      <>
                        <button onClick={() => startEditing(subject)} className="text-[#8c6b61] hover:text-[#c27c65] transition-colors">
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button onClick={() => deleteSubject(subject.id)} className="text-[#8c6b61] hover:text-red-400 transition-colors">
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Progress Bar */}
                <div className="mb-6 space-y-2">
                  <div className="flex justify-between text-sm font-medium text-[#cca99f]">
                    <span>Syllabus Progress</span>
                    <span className="text-[#fcf6f4]">{progress}%</span>
                  </div>
                  <div className="h-2 w-full bg-[#1f1411] rounded-full overflow-hidden border border-[#2e1f1b]">
                    <div 
                      className="h-full bg-[#c27c65] transition-all duration-500 ease-out relative"
                      style={{ width: `${progress}%` }}
                    >
                      <div className="absolute inset-0 bg-white/20"></div>
                    </div>
                  </div>
                </div>

                {/* Topics List */}
                <div className="flex-1 space-y-2 overflow-y-auto max-h-64 mb-4 pr-2">
                  {subject.topics.map((topic, index) => {
                    const isItemBeingDragged = draggingTopicInfo?.subjectId === subject.id && draggingTopicInfo?.topicIndex === index;
                    
                    return (
                      <div 
                        key={topic.id} 
                        draggable="true"
                        onDragStart={() => handleDragStart(subject.id, index)}
                        onDragOver={(e) => handleDragOver(e, subject.id, index)}
                        onDragEnd={handleDragEnd}
                        onClick={() => toggleTopic(subject.id, topic.id)}
                        className={`flex items-center gap-3 p-3 bg-[#2a1c17] rounded-lg cursor-pointer transition-all group border border-transparent hover:border-[#4a3833] ${
                          isItemBeingDragged ? 'opacity-40 bg-[#1f1411] scale-[0.98]' : 'hover:bg-[#3d2924]'
                        }`}
                      >
                        {/* Drag Handle Icon */}
                        <div className="text-[#5e453d] group-hover:text-[#8c6b61] transition-colors cursor-grab active:cursor-grabbing">
                          <Move className="w-4 h-4" />
                        </div>

                        {topic.completed ? 
                          <CheckCircle2 className="w-5 h-5 text-[#c27c65] shrink-0" /> : 
                          <Circle className="w-5 h-5 text-[#5e453d] group-hover:text-[#8c6b61] transition-colors shrink-0" />
                        }
                        <span className={`flex-1 text-sm ${topic.completed ? 'text-[#8c6b61] line-through' : 'text-[#e8dedb]'}`}>
                          {topic.title}
                        </span>
                        <button 
                          onClick={(e) => deleteTopic(subject.id, topic.id, e)}
                          className="opacity-0 group-hover:opacity-100 text-[#8c6b61] hover:text-red-400 transition-all"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    );
                  })}
                  {subject.topics.length === 0 && <p className="text-sm text-[#8c6b61] italic px-2">No topics added yet.</p>}
                </div>

                {/* Add Topic Input */}
                <form onSubmit={(e) => addTopic(subject.id, e)} className="mt-auto relative">
                  <input
                    type="text"
                    placeholder="Add a syllabus topic..."
                    className="w-full bg-[#1a100e] border border-[#4a3833] text-[#fcf6f4] placeholder:text-[#8c6b61] rounded-lg py-3 pl-4 pr-10 text-sm outline-none focus:border-[#c27c65] transition-colors"
                    value={newTopicInputs[subject.id] || ''}
                    onChange={(e) => setNewTopicInputs({...newTopicInputs, [subject.id]: e.target.value})}
                  />
                  <button type="submit" className="absolute right-3 top-1/2 -translate-y-1/2 text-[#8c6b61] hover:text-[#c27c65] transition-colors p-1 bg-[#1a100e]">
                    <Plus className="w-5 h-5" />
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