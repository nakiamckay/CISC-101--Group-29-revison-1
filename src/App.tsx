/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Heart, 
  Bug, 
  MapPin, 
  Briefcase, 
  User, 
  Settings, 
  MessageCircle, 
  RefreshCw, 
  X, 
  ShieldCheck,
  ChevronRight,
  Send,
  Trash2,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { UserProfile, Match, Message, Gender, RelationshipGoal, SobrietyStatus } from './types';
import { MOCK_USERS } from './mockData';
import { generateLoveBugIntro } from './lib/gemini';

// --- Components ---

const Button = ({ children, onClick, variant = 'primary', className = '', disabled = false }: any) => {
  const variants: any = {
    primary: 'bg-love-500 text-white hover:bg-love-600 shadow-md',
    secondary: 'bg-love-100 text-love-700 hover:bg-love-200',
    outline: 'border-2 border-love-200 text-love-600 hover:bg-love-50',
    ghost: 'text-gray-500 hover:bg-gray-100',
    danger: 'text-red-500 hover:bg-red-50'
  };
  
  return (
    <button 
      onClick={onClick}
      disabled={disabled}
      className={`px-4 py-2 rounded-full font-medium transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none flex items-center justify-center gap-2 ${variants[variant]} ${className}`}
    >
      {children}
    </button>
  );
};

const Input = ({ label, value, onChange, type = 'text', placeholder = '', options }: any) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label className="text-sm font-semibold text-gray-700 ml-1">{label}</label>}
    {options ? (
      <select 
        value={value} 
        onChange={(e) => onChange(e.target.value)}
        className="bg-white border-2 border-love-100 rounded-2xl px-4 py-2.5 focus:border-love-400 outline-none transition-colors appearance-none"
      >
        {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
      </select>
    ) : (
      <input 
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="bg-white border-2 border-love-100 rounded-2xl px-4 py-2.5 focus:border-love-400 outline-none transition-colors"
      />
    )}
  </div>
);

const MultiSelect = ({ label, options, selected, onChange }: any) => (
  <div className="flex flex-col gap-1.5 w-full">
    {label && <label className="text-sm font-semibold text-gray-700 ml-1">{label}</label>}
    <div className="flex flex-wrap gap-2">
      {options.map((opt: string) => (
        <button
          key={opt}
          onClick={() => {
            if (selected.includes(opt)) {
              onChange(selected.filter((s: string) => s !== opt));
            } else {
              onChange([...selected, opt]);
            }
          }}
          className={`px-3 py-1.5 rounded-full text-sm font-medium transition-all ${
            selected.includes(opt) 
              ? 'bg-love-500 text-white' 
              : 'bg-white border-2 border-love-100 text-gray-600 hover:border-love-200'
          }`}
        >
          {opt}
        </button>
      ))}
    </div>
  </div>
);

// --- Main App ---

export default function App() {
  const [step, setStep] = useState<'onboarding' | 'guidelines' | 'dashboard' | 'chat'>('onboarding');
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [matches, setMatches] = useState<Match[]>([]);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);
  const [isLocationEnabled, setIsLocationEnabled] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [agreedToGuidelines, setAgreedToGuidelines] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    age: 25,
    gender: 'Female' as Gender,
    location: '',
    interests: [] as string[],
    hobbies: [] as string[],
    employment: '',
    sobriety: 'Social Drinker' as SobrietyStatus,
    relationshipGoal: 'Long-term' as RelationshipGoal,
    genderPreference: ['Male'] as Gender[],
    sobrietyPreference: ['Social Drinker', 'Sober'] as SobrietyStatus[],
    agePreferenceMin: 23,
    agePreferenceMax: 30,
    bio: ''
  });

  const interestOptions = ['Nature', 'Music', 'Tech', 'Art', 'Fashion', 'Fitness', 'Cooking', 'Travel', 'Gaming', 'Reading'];
  const hobbyOptions = ['Hiking', 'Coding', 'Painting', 'Yoga', 'Photography', 'Baking', 'Dancing', 'Gardening', 'Chess'];
  const genderOptions: Gender[] = ['Male', 'Female', 'Non-binary', 'Other'];
  const sobrietyOptions: SobrietyStatus[] = ['Sober', 'Social Drinker', 'Occasional', 'Not Sober'];
  const goalOptions: RelationshipGoal[] = ['Long-term', 'Short-term', 'Casual', 'Friendship', 'Marriage'];

  const findMatches = async (user: UserProfile) => {
    setIsLoading(true);
    
    // Filter logic based on requirements
    const potentialMatches = MOCK_USERS.filter(mock => {
      // Dealbreakers: Gender Preference
      const genderMatch = user.genderPreference.includes(mock.gender) && mock.genderPreference.includes(user.gender);
      
      // Dealbreakers: Age Range (±2 years preference)
      const userAgePrefMatch = mock.age >= user.agePreferenceMin && mock.age <= user.agePreferenceMax;
      const mockAgePrefMatch = user.age >= mock.agePreferenceMin && user.age <= mock.agePreferenceMax;
      
      // Dealbreakers: Sobriety
      const sobrietyMatch = user.sobrietyPreference.includes(mock.sobriety) && mock.sobrietyPreference.includes(user.sobriety);

      return genderMatch && userAgePrefMatch && mockAgePrefMatch && sobrietyMatch;
    });

    // If not enough matches, relax constraints slightly or just pick random for demo
    let finalSelection = potentialMatches.slice(0, 3);
    if (finalSelection.length < 2) {
      finalSelection = MOCK_USERS.slice(0, 2);
    }

    const newMatches: Match[] = await Promise.all(finalSelection.map(async (mock) => {
      const introData = await generateLoveBugIntro(user, mock);
      return {
        id: Math.random().toString(36).substr(2, 9),
        user: mock,
        lovebugIntro: introData.intro,
        dateIdea: introData.dateIdea,
        messages: [
          { id: '1', senderId: 'lovebug', text: introData.intro, timestamp: Date.now() },
          { id: '2', senderId: 'lovebug', text: `Here's a date idea for you two: ${introData.dateIdea}`, timestamp: Date.now() + 1000 }
        ],
        isUnmatched: false
      };
    }));

    setMatches(newMatches);
    setIsLoading(false);
  };

  const handleOnboardingSubmit = () => {
    const user: UserProfile = {
      id: 'me',
      ...formData,
      avatar: 'https://picsum.photos/seed/me/200'
    };
    setCurrentUser(user);
    setStep('guidelines');
  };

  const startMatching = () => {
    if (currentUser) {
      findMatches(currentUser);
      setStep('dashboard');
    }
  };

  const handleUnmatch = (matchId: string) => {
    setMatches(prev => prev.filter(m => m.id !== matchId));
    if (activeMatchId === matchId) {
      setStep('dashboard');
      setActiveMatchId(null);
    }
  };

  const activeMatch = useMemo(() => matches.find(m => m.id === activeMatchId), [matches, activeMatchId]);

  const [chatInput, setChatInput] = useState('');
  const handleSendMessage = () => {
    if (!chatInput.trim() || !activeMatchId) return;
    
    const newMessage: Message = {
      id: Date.now().toString(),
      senderId: 'me',
      text: chatInput,
      timestamp: Date.now()
    };

    setMatches(prev => prev.map(m => 
      m.id === activeMatchId 
        ? { ...m, messages: [...m.messages, newMessage] } 
        : m
    ));
    setChatInput('');
  };

  const [showProfile, setShowProfile] = useState(false);

  return (
    <div className="min-h-screen bg-bug-neutral flex flex-col max-w-md mx-auto shadow-2xl overflow-hidden relative border-x border-gray-100">
      
      {/* Profile Modal */}
      <AnimatePresence>
        {showProfile && activeMatch && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end"
            onClick={() => setShowProfile(false)}
          >
            <motion.div 
              initial={{ y: "100%" }}
              animate={{ y: 0 }}
              exit={{ y: "100%" }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="bg-white w-full rounded-t-[3rem] p-8 space-y-6 max-h-[90vh] overflow-y-auto"
              onClick={e => e.stopPropagation()}
            >
              <div className="w-12 h-1.5 bg-gray-200 rounded-full mx-auto mb-2" />
              <div className="flex flex-col items-center text-center space-y-4">
                <img 
                  src={activeMatch.user.avatar} 
                  alt={activeMatch.user.name} 
                  className="w-32 h-32 rounded-[2.5rem] object-cover ring-4 ring-love-50 shadow-xl shadow-love-100"
                  referrerPolicy="no-referrer"
                />
                <div>
                  <h2 className="text-3xl font-bold text-gray-800">{activeMatch.user.name}, {activeMatch.user.age}</h2>
                  <p className="text-love-500 font-medium flex items-center justify-center gap-1">
                    <MapPin size={16} /> {activeMatch.user.location}
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="bg-love-50/50 p-4 rounded-2xl border border-love-50">
                  <h4 className="text-xs font-bold text-love-400 uppercase tracking-widest mb-2">About</h4>
                  <p className="text-gray-700 leading-relaxed italic">"{activeMatch.user.bio}"</p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100">
                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                      <Briefcase size={10} /> Employment
                    </h4>
                    <p className="text-sm font-semibold text-gray-700">{activeMatch.user.employment}</p>
                  </div>
                  <div className="bg-gray-50 p-3 rounded-2xl border border-gray-100">
                    <h4 className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1 flex items-center gap-1">
                      <Heart size={10} /> Goal
                    </h4>
                    <p className="text-sm font-semibold text-gray-700">{activeMatch.user.relationshipGoal}</p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-2 ml-1">Interests & Hobbies</h4>
                  <div className="flex flex-wrap gap-2">
                    {[...activeMatch.user.interests, ...activeMatch.user.hobbies].map(tag => (
                      <span key={tag} className="bg-white border border-love-100 text-love-600 px-3 py-1 rounded-full text-xs font-medium">
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="bg-love-500/5 p-4 rounded-2xl border border-love-500/10">
                  <h4 className="text-xs font-bold text-love-500 uppercase tracking-widest mb-2 flex items-center gap-1">
                    <Bug size={14} /> LoveBug's Take
                  </h4>
                  <p className="text-sm text-love-700 leading-relaxed">{activeMatch.lovebugIntro}</p>
                </div>
              </div>

              <Button onClick={() => setShowProfile(false)} className="w-full py-4">
                Back to Chat
              </Button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-love-100 p-4 sticky top-0 z-20 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 bg-love-500 rounded-2xl flex items-center justify-center shadow-lg shadow-love-200 rotate-12">
            <Bug className="text-white w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-love-600 leading-none">LoveBug</h1>
            <p className="text-[10px] text-love-400 font-medium uppercase tracking-widest">Don't let love fly away</p>
          </div>
        </div>
        {step === 'dashboard' && (
          <div className="flex gap-2">
            <button 
              onClick={() => setIsLocationEnabled(!isLocationEnabled)}
              className={`p-2 rounded-full transition-colors ${isLocationEnabled ? 'bg-love-100 text-love-600' : 'bg-gray-100 text-gray-400'}`}
              title="Location Sharing"
            >
              <MapPin size={20} />
            </button>
            <button className="p-2 rounded-full bg-gray-100 text-gray-400 hover:text-love-500 transition-colors">
              <Settings size={20} />
            </button>
          </div>
        )}
        {step === 'chat' && (
          <button onClick={() => setStep('dashboard')} className="p-2 rounded-full hover:bg-gray-100 transition-colors">
            <X size={20} className="text-gray-400" />
          </button>
        )}
      </header>

      <main className="flex-1 overflow-y-auto p-4 custom-scrollbar">
        <AnimatePresence mode="wait">
          
          {/* Step 1: Onboarding */}
          {step === 'onboarding' && (
            <motion.div 
              key="onboarding"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="space-y-6 pb-10"
            >
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold text-gray-800">Welcome, LoveBug!</h2>
                <p className="text-gray-500">Let's find someone to flutter your heart. Tell us about yourself!</p>
              </div>

              <div className="bg-white p-6 rounded-3xl shadow-sm border border-love-50 space-y-4">
                <Input label="What's your name?" value={formData.name} onChange={(v: string) => setFormData({...formData, name: v})} placeholder="e.g. Flutter" />
                <div className="flex gap-4">
                  <Input label="Age" type="number" value={formData.age} onChange={(v: string) => setFormData({...formData, age: parseInt(v)})} />
                  <Input label="Gender" value={formData.gender} onChange={(v: Gender) => setFormData({...formData, gender: v})} options={genderOptions} />
                </div>
                <Input label="Where do you live?" value={formData.location} onChange={(v: string) => setFormData({...formData, location: v})} placeholder="City, State" />
                <Input label="Employment" value={formData.employment} onChange={(v: string) => setFormData({...formData, employment: v})} placeholder="What do you do?" />
                <Input label="Sobriety" value={formData.sobriety} onChange={(v: SobrietyStatus) => setFormData({...formData, sobriety: v})} options={sobrietyOptions} />
                <Input label="Relationship Goal" value={formData.relationshipGoal} onChange={(v: RelationshipGoal) => setFormData({...formData, relationshipGoal: v})} options={goalOptions} />
                
                <MultiSelect label="Interests" options={interestOptions} selected={formData.interests} onChange={(v: string[]) => setFormData({...formData, interests: v})} />
                <MultiSelect label="Hobbies" options={hobbyOptions} selected={formData.hobbies} onChange={(v: string[]) => setFormData({...formData, hobbies: v})} />
                
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-gray-700 ml-1">Age Preference Range</label>
                  <div className="flex items-center gap-4">
                    <input type="number" value={formData.agePreferenceMin} onChange={(e) => setFormData({...formData, agePreferenceMin: parseInt(e.target.value)})} className="w-full bg-white border-2 border-love-100 rounded-2xl px-4 py-2" />
                    <span className="text-gray-400">to</span>
                    <input type="number" value={formData.agePreferenceMax} onChange={(e) => setFormData({...formData, agePreferenceMax: parseInt(e.target.value)})} className="w-full bg-white border-2 border-love-100 rounded-2xl px-4 py-2" />
                  </div>
                </div>

                <MultiSelect label="Gender Preference" options={genderOptions} selected={formData.genderPreference} onChange={(v: Gender[]) => setFormData({...formData, genderPreference: v})} />
                <MultiSelect label="Sobriety Preference" options={sobrietyOptions} selected={formData.sobrietyPreference} onChange={(v: SobrietyStatus[]) => setFormData({...formData, sobrietyPreference: v})} />

                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-gray-700 ml-1">About You</label>
                  <textarea 
                    value={formData.bio} 
                    onChange={(e) => setFormData({...formData, bio: e.target.value})}
                    placeholder="Write a little something about yourself..."
                    className="bg-white border-2 border-love-100 rounded-2xl px-4 py-2.5 focus:border-love-400 outline-none transition-colors h-24 resize-none"
                  />
                </div>

                <Button onClick={handleOnboardingSubmit} className="w-full py-4 text-lg" disabled={!formData.name || !formData.location}>
                  Continue <ChevronRight size={20} />
                </Button>
              </div>
            </motion.div>
          )}

          {/* Step 2: Guidelines */}
          {step === 'guidelines' && (
            <motion.div 
              key="guidelines"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="flex flex-col items-center justify-center h-full space-y-8 py-10"
            >
              <div className="w-20 h-20 bg-love-100 rounded-full flex items-center justify-center text-love-500">
                <ShieldCheck size={48} />
              </div>
              <div className="text-center space-y-4">
                <h2 className="text-2xl font-bold">Community Guidelines</h2>
                <div className="bg-white p-6 rounded-3xl border border-love-100 text-left space-y-4 text-gray-600 text-sm">
                  <p>• I am at least 18 years of age.</p>
                  <p>• I will be respectful and kind to all LoveBugs.</p>
                  <p>• I will not share confidential information.</p>
                  <p>• I will prioritize safety and use location sharing features responsibly.</p>
                  <p>• No harassment, hate speech, or creepy behavior allowed!</p>
                </div>
                <label className="flex items-center gap-3 cursor-pointer group justify-center py-2">
                  <input 
                    type="checkbox" 
                    checked={agreedToGuidelines} 
                    onChange={(e) => setAgreedToGuidelines(e.target.checked)}
                    className="w-5 h-5 accent-love-500 rounded border-love-200"
                  />
                  <span className="text-gray-700 font-medium group-hover:text-love-600 transition-colors">I agree to the guidelines</span>
                </label>
              </div>
              <Button onClick={startMatching} disabled={!agreedToGuidelines} className="w-full py-4 text-lg">
                Find My Matches! <Heart size={20} fill="currentColor" />
              </Button>
            </motion.div>
          )}

          {/* Step 3: Dashboard */}
          {step === 'dashboard' && (
            <motion.div 
              key="dashboard"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="space-y-6 pb-10"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-2xl font-bold text-gray-800">Your Matches</h2>
                <button 
                  onClick={() => currentUser && findMatches(currentUser)}
                  className="flex items-center gap-2 text-love-500 font-semibold hover:text-love-600 transition-colors"
                  disabled={isLoading}
                >
                  <RefreshCw size={18} className={isLoading ? 'animate-spin' : ''} />
                  Refresh
                </button>
              </div>

              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-4">
                  <div className="relative">
                    <div className="w-16 h-16 border-4 border-love-100 border-t-love-500 rounded-full animate-spin"></div>
                    <Bug className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-love-500 w-6 h-6 animate-pulse" />
                  </div>
                  <p className="text-love-400 font-medium italic">LoveBug is scouring the garden for you...</p>
                </div>
              ) : (
                <div className="grid gap-4">
                  {matches.length > 0 ? (
                    matches.map((match) => (
                      <motion.div 
                        key={match.id}
                        layoutId={match.id}
                        className="bg-white rounded-3xl overflow-hidden shadow-sm border border-love-50 hover:shadow-md transition-shadow group"
                      >
                        <div className="flex p-4 gap-4">
                          <img 
                            src={match.user.avatar} 
                            alt={match.user.name} 
                            className="w-20 h-20 rounded-2xl object-cover ring-2 ring-love-50"
                            referrerPolicy="no-referrer"
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex justify-between items-start">
                              <h3 className="font-bold text-lg text-gray-800 truncate">{match.user.name}, {match.user.age}</h3>
                              <button onClick={() => handleUnmatch(match.id)} className="p-1 text-gray-300 hover:text-red-400 transition-colors">
                                <Trash2 size={16} />
                              </button>
                            </div>
                            <p className="text-sm text-gray-500 flex items-center gap-1">
                              <MapPin size={14} className="text-love-300" /> {match.user.location}
                            </p>
                            <div className="flex gap-1 mt-2 overflow-x-auto no-scrollbar">
                              {match.user.interests.slice(0, 2).map(interest => (
                                <span key={interest} className="text-[10px] bg-love-50 text-love-600 px-2 py-0.5 rounded-full font-bold uppercase tracking-wider">
                                  {interest}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                        <div className="bg-love-50/50 p-3 flex items-center justify-between border-t border-love-50">
                          <div className="flex items-center gap-2 text-love-600 text-xs font-semibold">
                            <MessageCircle size={14} />
                            <span>LoveBug intro waiting!</span>
                          </div>
                          <Button 
                            variant="primary" 
                            className="py-1.5 px-4 text-xs"
                            onClick={() => {
                              setActiveMatchId(match.id);
                              setStep('chat');
                            }}
                          >
                            Chat Now
                          </Button>
                        </div>
                      </motion.div>
                    ))
                  ) : (
                    <div className="text-center py-20 space-y-4">
                      <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-300">
                        <Bug size={32} />
                      </div>
                      <p className="text-gray-400">No matches found in this patch. Try refreshing!</p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          )}

          {/* Step 4: Chat View */}
          {step === 'chat' && activeMatch && (
            <motion.div 
              key="chat"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              className="flex flex-col h-full -mx-4 -mt-4 bg-white"
            >
              {/* Chat Header */}
              <div className="p-4 border-b border-love-50 flex items-center gap-3 bg-white sticky top-0 z-10">
                <img 
                  src={activeMatch.user.avatar} 
                  alt={activeMatch.user.name} 
                  className="w-10 h-10 rounded-full object-cover"
                  referrerPolicy="no-referrer"
                />
                <div className="flex-1 cursor-pointer" onClick={() => setShowProfile(true)}>
                  <h3 className="font-bold text-gray-800 leading-none">{activeMatch.user.name}</h3>
                  <p className="text-[10px] text-green-500 font-bold uppercase tracking-widest mt-1 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 bg-green-500 rounded-full animate-pulse"></span> Active Now
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setShowProfile(true)} className="p-2 text-gray-400 hover:text-love-500 transition-colors" title="View Profile">
                    <Info size={20} />
                  </button>
                  <button onClick={() => handleUnmatch(activeMatch.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors" title="Unmatch">
                    <Trash2 size={20} />
                  </button>
                </div>
              </div>

              {/* Messages Area */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-bug-neutral/30">
                {activeMatch.messages.map((msg) => (
                  <div 
                    key={msg.id} 
                    className={`flex ${msg.senderId === 'me' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div className={`max-w-[85%] rounded-2xl p-3 text-sm shadow-sm ${
                      msg.senderId === 'lovebug' 
                        ? 'bg-love-500 text-white rounded-tl-none' 
                        : msg.senderId === 'me'
                          ? 'bg-white text-gray-800 rounded-tr-none border border-love-100'
                          : 'bg-love-100 text-love-800 rounded-tl-none'
                    }`}>
                      {msg.senderId === 'lovebug' && (
                        <div className="flex items-center gap-1 mb-1 text-[10px] font-bold uppercase tracking-widest opacity-80">
                          <Bug size={10} /> LoveBug AI
                        </div>
                      )}
                      <p className="leading-relaxed">{msg.text}</p>
                      <span className="text-[10px] opacity-60 mt-1 block text-right">
                        {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>
                ))}
                
                {isLocationEnabled && (
                  <div className="flex justify-center">
                    <div className="bg-blue-50 text-blue-600 text-[10px] font-bold px-3 py-1 rounded-full flex items-center gap-1 border border-blue-100">
                      <ShieldCheck size={12} /> Location sharing is active for your safety
                    </div>
                  </div>
                )}
              </div>

              {/* Input Area */}
              <div className="p-4 border-t border-love-50 bg-white">
                <div className="flex gap-2 bg-gray-100 rounded-2xl p-1 pr-2 items-center">
                  <input 
                    type="text" 
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
                    placeholder="Type a message..."
                    className="flex-1 bg-transparent border-none outline-none px-3 py-2 text-sm"
                  />
                  <button 
                    onClick={handleSendMessage}
                    disabled={!chatInput.trim()}
                    className="p-2 bg-love-500 text-white rounded-xl hover:bg-love-600 transition-colors disabled:opacity-50"
                  >
                    <Send size={18} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}

        </AnimatePresence>
      </main>

      {/* Navigation (Only on Dashboard) */}
      {step === 'dashboard' && (
        <nav className="bg-white border-t border-love-100 p-2 flex justify-around items-center">
          <button className="p-3 text-love-500 flex flex-col items-center gap-1">
            <Heart size={24} fill="currentColor" />
            <span className="text-[10px] font-bold uppercase">Matches</span>
          </button>
          <button className="p-3 text-gray-300 hover:text-love-400 flex flex-col items-center gap-1 transition-colors">
            <User size={24} />
            <span className="text-[10px] font-bold uppercase">Profile</span>
          </button>
          <button className="p-3 text-gray-300 hover:text-love-400 flex flex-col items-center gap-1 transition-colors">
            <Settings size={24} />
            <span className="text-[10px] font-bold uppercase">Settings</span>
          </button>
        </nav>
      )}

      {/* Global Loading Overlay */}
      {isLoading && step !== 'dashboard' && (
        <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-50 flex flex-col items-center justify-center p-10 text-center space-y-6">
          <div className="relative">
            <div className="w-24 h-24 border-8 border-love-100 border-t-love-500 rounded-full animate-spin"></div>
            <Bug className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 text-love-500 w-10 h-10" />
          </div>
          <div className="space-y-2">
            <h3 className="text-xl font-bold text-gray-800">Hang tight, LoveBug!</h3>
            <p className="text-gray-500 italic">"We're busy as bees finding your perfect match..."</p>
            <p className="text-gray-400 text-sm">"Don't worry, we're not just winging it!"</p>
          </div>
        </div>
      )}
    </div>
  );
}
