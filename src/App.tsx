/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Plus, X, Play, Square, Pause, Trash2 } from 'lucide-react';

interface Sound {
  id: string;
  name: string;
  emoji: string;
  src: string;
  isCustom?: boolean;
}

interface ActiveSound extends Sound {
  volume: number; // 0 to 1
}

const DEFAULT_SOUNDS: Sound[] = [];

const MAX_SOUNDS = 15;

export default function App() {
  const [availableSounds, setAvailableSounds] = useState<Sound[]>(DEFAULT_SOUNDS);
  const [activeSounds, setActiveSounds] = useState<ActiveSound[]>([]);
  
  // Custom Sound Modal States
  const [pendingSoundFile, setPendingSoundFile] = useState<File | null>(null);
  const [newSoundName, setNewSoundName] = useState("");
  const [newSoundEmoji, setNewSoundEmoji] = useState("🎵");

  // Timer states
  const [timerDuration, setTimerDuration] = useState<number>(30 * 60); // 30 minutes in seconds
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const [isTimerRunning, setIsTimerRunning] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Audio references to update volume smoothly
  const audioRefs = useRef<{ [key: string]: HTMLAudioElement }>({});

  useEffect(() => {
    let interval: NodeJS.Timeout;
    if (isTimerRunning && timeLeft !== null && timeLeft > 0) {
      interval = setInterval(() => {
        setTimeLeft((prev) => (prev !== null && prev > 0 ? prev - 1 : 0));
      }, 1000);
    } else if (isTimerRunning && timeLeft === 0) {
      // Timer finished -> clear all active sounds or pause them
      setIsTimerRunning(false);
      Object.values(audioRefs.current).forEach(audio => {
        if (audio) {
          audio.pause();
          audio.currentTime = 0;
        }
      });
      setActiveSounds([]);
    }
    return () => clearInterval(interval);
  }, [isTimerRunning, timeLeft]);

  // Calculate global volume multiplier based on timer progress
  const timerMultiplier = useMemo(() => {
    if (!isTimerRunning || timeLeft === null) return 1;
    return Math.max(0, timeLeft / timerDuration);
  }, [isTimerRunning, timeLeft, timerDuration]);

  // Update audio element volumes when multiplier or activeSounds change
  useEffect(() => {
    activeSounds.forEach(sound => {
      const audioEl = audioRefs.current[sound.id];
      if (audioEl && !audioEl.paused) {
        audioEl.volume = sound.volume * timerMultiplier;
      }
    });
  }, [activeSounds, timerMultiplier]);

  const handleAddCustomSound = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && availableSounds.length < MAX_SOUNDS) {
      setPendingSoundFile(file);
      setNewSoundName(file.name.split('.')[0]);
      setNewSoundEmoji("🎵");
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const confirmAddSound = () => {
    if (pendingSoundFile) {
      const url = URL.createObjectURL(pendingSoundFile);
      const newSound: Sound = {
        id: `custom_${Date.now()}`,
        name: newSoundName.trim() || 'Nuevo Sonido',
        emoji: newSoundEmoji.trim() || '🎵',
        src: url,
        isCustom: true
      };
      setAvailableSounds([...availableSounds, newSound]);
      setPendingSoundFile(null);
    }
  };

  const cancelAddSound = () => {
    setPendingSoundFile(null);
  };

  const toggleActiveSound = (sound: Sound) => {
    const audioEl = audioRefs.current[sound.id];

    if (activeSounds.find(s => s.id === sound.id)) {
      setActiveSounds(activeSounds.filter(s => s.id !== sound.id));
      // Stop audio
      if (audioEl) {
        audioEl.pause();
        audioEl.currentTime = 0;
      }
    } else {
      setActiveSounds([...activeSounds, { ...sound, volume: 0.5 }]);
      if (audioEl) {
        audioEl.volume = 0.5 * timerMultiplier;
        audioEl.play().catch(err => console.log('Audio autoplay blocked', err));
      }
    }
  };

  const deleteSound = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    const audioEl = audioRefs.current[id];
    if (audioEl) {
      audioEl.pause();
      audioEl.currentTime = 0;
    }
    setActiveSounds(prev => prev.filter(s => s.id !== id));
    setAvailableSounds(prev => prev.filter(s => s.id !== id));
  };

  const updateSoundVolume = (id: string, newVolume: number) => {
    setActiveSounds(activeSounds.map(s => s.id === id ? { ...s, volume: newVolume } : s));
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const startTimer = () => {
    if (timeLeft === null || timeLeft === 0) {
      setTimeLeft(timerDuration);
    }
    setIsTimerRunning(true);
  };

  const stopTimer = () => {
    setIsTimerRunning(false);
    setTimeLeft(null);
  };

  return (
    <div className="h-full bg-[#080808] text-white overflow-hidden font-sans flex flex-col safe-area-pt safe-area-pb relative">
      
      {/* Añadir Sonido Modal */}
      {pendingSoundFile && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4">
          <div className="bg-[#111111] border border-neutral-800 p-6 rounded-2xl w-full max-w-sm flex flex-col gap-5">
            <h3 className="text-xl font-serif text-white">Importar Sonido</h3>
            
            <div className="space-y-4">
              <div>
                <label className="text-xs text-neutral-500 uppercase tracking-wider mb-2 block">Nombre</label>
                <input 
                  type="text" 
                  value={newSoundName} 
                  onChange={e => setNewSoundName(e.target.value)} 
                  className="w-full bg-[#1a1a1a] border border-neutral-800 rounded-xl p-4 text-white focus:border-indigo-500 focus:outline-none transition-colors"
                  placeholder="Ej: Mi Lluvia"
                />
              </div>

              <div>
                <label className="text-xs text-neutral-500 uppercase tracking-wider mb-2 block">Emoticono</label>
                <input 
                  type="text" 
                  value={newSoundEmoji} 
                  onChange={e => setNewSoundEmoji(e.target.value)} 
                  maxLength={2}
                  className="w-full bg-[#1a1a1a] border border-neutral-800 rounded-xl p-4 text-white focus:border-indigo-500 focus:outline-none transition-colors text-xl"
                  placeholder="🎵"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-2">
              <button 
                onClick={cancelAddSound} 
                className="flex-1 py-3 rounded-xl border border-neutral-700 text-neutral-300 hover:bg-neutral-800 transition-colors font-medium"
              >
                Cancelar
              </button>
              <button 
                onClick={confirmAddSound} 
                className="flex-1 py-3 rounded-xl bg-indigo-600 text-white hover:bg-indigo-500 transition-colors font-medium shadow-lg shadow-indigo-900/20"
              >
                Añadir
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="max-w-5xl mx-auto w-full flex-1 flex flex-col px-4 md:px-8 py-2 md:py-6 overflow-hidden">
        
        {/* Header & Timer Section matching Elegant Dark */}
        <header className="flex flex-col md:flex-row justify-between items-center md:items-start mb-6 gap-4 shrink-0">
          <div className="text-center md:text-left">
            <h1 className="text-3xl font-serif italic tracking-wide text-neutral-100 mb-1">
              Ambiente.
            </h1>
            <p className="text-neutral-500 text-sm">
              Crea tu atmósfera perfecta para descansar
            </p>
          </div>
          
          <div className="bg-[#141414] border border-neutral-800 rounded-full px-4 md:px-6 py-3 flex items-center space-x-4">
            <div className="hidden sm:block text-xs uppercase tracking-widest text-neutral-500">Temporizador</div>
            <div className="text-xl font-mono text-indigo-400">
              {timeLeft !== null ? formatTime(timeLeft) : formatTime(timerDuration)}
            </div>
            
            <div className="flex items-center space-x-3">
              {!isTimerRunning && timeLeft === null && (
                <div className="flex items-center gap-2">
                  <input 
                    type="range" 
                    min="300" max="7200" step="300" 
                    value={timerDuration} 
                    onChange={(e) => setTimerDuration(Number(e.target.value))}
                    className="w-24 accent-indigo-500 h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer"
                  />
                </div>
              )}
              
              <button 
                onClick={isTimerRunning ? () => setIsTimerRunning(false) : startTimer}
                className="w-8 h-8 rounded-full flex items-center justify-center bg-indigo-600 text-white hover:bg-indigo-500 transition-colors shadow-lg shadow-indigo-900/20"
                title={isTimerRunning ? "Pausar" : "Iniciar"}
              >
                 {isTimerRunning ? <Pause fill="currentColor" className="w-4 h-4" /> : <Play fill="currentColor" className="w-4 h-4 ml-0.5" />}
              </button>
              
              {timeLeft !== null && (
                <button 
                  onClick={stopTimer}
                  className="w-8 h-8 rounded-full flex items-center justify-center border border-neutral-700 text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors"
                  title="Detener"
                >
                   <Square fill="currentColor" className="w-3 h-3" />
                </button>
              )}
            </div>

            {isTimerRunning && (
              <>
                <div className="h-4 w-px bg-neutral-700 hidden sm:block"></div>
                <div className="hidden sm:flex items-center space-x-2">
                  <span className="text-[10px] text-neutral-400 uppercase">Fade-out activo</span>
                  <div className="w-2 h-2 bg-indigo-500 rounded-full shadow-[0_0_8px_rgba(99,102,241,0.6)]"></div>
                </div>
              </>
            )}
          </div>
        </header>

        {/* Top Section: Available Sounds */}
        <section className="mb-4 shrink-0 overflow-y-auto custom-scrollbar max-h-[40vh] pb-2">
          <div className="flex justify-between items-end mb-4">
             <h2 className="text-xs uppercase tracking-[0.2em] text-neutral-500 font-bold">Biblioteca de Sonidos</h2>
             <span className="text-xs text-neutral-600">{availableSounds.length} / {MAX_SOUNDS}</span>
          </div>
          
          <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 gap-3">
            {availableSounds.map(sound => {
              const isActive = activeSounds.some(s => s.id === sound.id);
              return (
                <button
                  key={sound.id}
                  onClick={() => toggleActiveSound(sound)}
                  className={`relative p-4 rounded-xl flex flex-col items-center transition-all group ${
                    isActive 
                      ? 'bg-indigo-900/20 border border-indigo-500/50' 
                      : 'bg-[#111111] hover:bg-[#1a1a1a] border border-neutral-800'
                  }`}
                >
                  <div 
                    onClick={(e) => deleteSound(sound.id, e)} 
                    className="absolute top-2 right-2 w-6 h-6 flex items-center justify-center rounded-full bg-neutral-900/60 text-neutral-500 hover:text-red-400 hover:bg-neutral-800 z-10 transition-colors opacity-80"
                    title="Eliminar sonido"
                  >
                    <Trash2 className="w-3 h-3" />
                  </div>
                  <span className={`text-2xl mt-4 mb-2 transition-transform ${isActive ? '' : 'group-hover:scale-110'}`}>
                    {sound.emoji}
                  </span>
                  <span className={`text-[10px] sm:text-xs font-medium truncate w-full text-center ${isActive ? 'text-indigo-300' : 'text-neutral-400'}`}>
                    {sound.name}
                  </span>
                </button>
              );
            })}

            {availableSounds.length < MAX_SOUNDS && (
              <label className="bg-indigo-600 hover:bg-indigo-500 p-4 rounded-xl flex flex-col items-center justify-center cursor-pointer shadow-lg shadow-indigo-900/20 transition-all text-white">
                <Plus className="w-8 h-8 mb-2" />
                <span className="text-xs font-bold text-center">Añadir sonido</span>
                <input 
                  type="file" 
                  accept="audio/*" 
                  className="hidden" 
                  ref={fileInputRef}
                  onChange={handleAddCustomSound}
                />
              </label>
            )}
          </div>
        </section>

        {/* Bottom Section: Active Sounds Mix */}
        <section className="flex-1 bg-[#101010] border-t border-neutral-800 -mx-4 md:-mx-8 px-4 md:px-8 pt-6 pb-2 mt-4 min-h-0 flex flex-col">
           <div className="flex items-center justify-between mb-6 shrink-0">
             <h2 className="text-xs uppercase tracking-[0.2em] text-neutral-500 font-bold">Mezclador Activo</h2>
             <div className="text-neutral-600 text-[10px]">{activeSounds.length} SONIDOS EN BUCLE</div>
           </div>
           
           <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4">
             {activeSounds.length === 0 && (
                <div className="text-center py-8 text-neutral-600 text-sm italic font-serif">
                  No hay sonidos activos. Selecciona alguno arriba.
                </div>
             )}
             {activeSounds.map(sound => (
                <div key={`active_${sound.id}`} className="flex items-center space-x-4 md:space-x-6 bg-[#161616] p-4 rounded-2xl border border-neutral-800">
                   <div className="w-12 h-12 bg-neutral-800 shrink-0 rounded-full flex items-center justify-center text-2xl">
                     {sound.emoji}
                   </div>
                   <div className="flex-1">
                     <div className="flex justify-between mb-2 items-center">
                       <span className="text-sm font-medium text-neutral-200">{sound.name}</span>
                       <span className="text-xs text-neutral-500 font-mono">{Math.round(sound.volume * 100)}%</span>
                     </div>
                     <input 
                       type="range" 
                       min="0" max="1" step="0.01" 
                       value={sound.volume}
                       onChange={(e) => updateSoundVolume(sound.id, Number(e.target.value))}
                       className="w-full accent-indigo-500 h-1 bg-neutral-700 rounded-lg appearance-none cursor-pointer"
                     />
                   </div>
                   <button 
                     onClick={() => toggleActiveSound(sound)}
                     className="w-10 h-10 shrink-0 flex items-center justify-center text-neutral-600 hover:text-red-400 hover:bg-red-400/10 rounded-full transition-colors"
                   >
                     <X className="w-4 h-4" />
                   </button>
                </div>
             ))}
           </div>
        </section>

      </div>

      {/* Hidden audio elements for active sounds */}
      {availableSounds.map(sound => (
        <audio
          key={`audio_${sound.id}`}
          ref={el => {
            if (el) audioRefs.current[sound.id] = el;
          }}
          src={sound.src}
          preload="auto"
          loop
        />
      ))}
    </div>
  );
}

