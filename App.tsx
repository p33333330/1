import React, { useState } from 'react';
import Sketch from './components/Sketch';
import { audioEngine } from './services/audioEngine';
import { Play, Pause, Info } from 'lucide-react';

const App: React.FC = () => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  const handleStart = async () => {
    try {
      await audioEngine.init();
      setIsPlaying(true);
      setHasStarted(true);
    } catch (e) {
      console.error("Audio init failed", e);
    }
  };

  const togglePlay = () => {
    if (isPlaying) {
      audioEngine.stop();
      setIsPlaying(false);
    } else {
      audioEngine.init();
      setIsPlaying(true);
    }
  };

  return (
    <div className="relative w-screen h-screen bg-black overflow-hidden font-sans text-white">
      {/* Background Canvas */}
      <Sketch isPlaying={isPlaying} />

      {/* UI Overlay */}
      <div className="absolute inset-0 z-10 pointer-events-none flex flex-col justify-between p-6">
        
        {/* Header */}
        <header className="flex justify-between items-start pointer-events-auto">
          <div>
            <h1 className="text-2xl font-bold tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-pink-600">
              MOTION PUPPET
            </h1>
            <p className="text-sm text-gray-400 opacity-75">
              Move your finger/body to control the puppet and music.
            </p>
          </div>
          <button 
            onClick={() => setShowInfo(!showInfo)}
            className="p-2 bg-white/10 backdrop-blur-md rounded-full hover:bg-white/20 transition-all"
          >
            <Info size={20} />
          </button>
        </header>

        {/* Center Start Button (Only visible initially) */}
        {!hasStarted && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 pointer-events-auto text-center">
            <button
              onClick={handleStart}
              className="group relative inline-flex items-center justify-center px-8 py-4 font-bold text-white transition-all duration-200 bg-indigo-600 font-lg rounded-full hover:bg-indigo-500 hover:scale-105 focus:outline-none ring-offset-2 focus:ring-2 ring-indigo-400"
            >
              <Play className="mr-2 fill-current" />
              START EXPERIENCE
              <div className="absolute inset-0 rounded-full ring-2 ring-white/20 group-hover:ring-white/40 animate-pulse"></div>
            </button>
            <p className="mt-4 text-xs text-gray-500 max-w-xs mx-auto">
              Camera access required. Audio will play.
            </p>
          </div>
        )}

        {/* Footer Controls */}
        {hasStarted && (
          <div className="flex justify-center pointer-events-auto">
             <button
              onClick={togglePlay}
              className="p-4 bg-white/10 backdrop-blur-md rounded-full hover:bg-white/20 transition-all border border-white/10"
            >
              {isPlaying ? <Pause size={24} /> : <Play size={24} />}
            </button>
          </div>
        )}

        {/* Info Modal */}
        {showInfo && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center pointer-events-auto p-4">
             <div className="bg-gray-900 border border-gray-700 p-6 rounded-2xl max-w-md w-full shadow-2xl">
                <h2 className="text-xl font-bold mb-4 text-white">How it works</h2>
                <ul className="space-y-3 text-gray-300 text-sm">
                  <li className="flex gap-3">
                    <span className="bg-indigo-900 text-indigo-300 w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shrink-0">1</span>
                    Allow camera access. Your video is processed locally and never sent to a server.
                  </li>
                  <li className="flex gap-3">
                    <span className="bg-pink-900 text-pink-300 w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shrink-0">2</span>
                    Move your hand or body. The puppet follows the "center of motion".
                  </li>
                  <li className="flex gap-3">
                    <span className="bg-purple-900 text-purple-300 w-6 h-6 flex items-center justify-center rounded-full text-xs font-bold shrink-0">3</span>
                    <p>
                      <strong>Stillness:</strong> Black & White puppet, calm ambient drone.<br/>
                      <strong>Movement:</strong> Colorful puppet, rhythmic music builds up.
                    </p>
                  </li>
                </ul>
                <button 
                  onClick={() => setShowInfo(false)}
                  className="mt-6 w-full py-3 bg-white text-black font-bold rounded-lg hover:bg-gray-200"
                >
                  Close
                </button>
             </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default App;