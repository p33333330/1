import React, { useEffect, useRef, useState } from 'react';
import p5 from 'p5';
import { audioEngine } from '../services/audioEngine';
import { MotionStats } from '../types';

interface SketchProps {
  isPlaying: boolean;
}

const Sketch: React.FC<SketchProps> = ({ isPlaying }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const p5Instance = useRef<p5 | null>(null);

  // Stats for the visualizer
  const motionStats = useRef<MotionStats>({ score: 0, x: 0, y: 0 });

  useEffect(() => {
    if (!containerRef.current) return;

    const sketch = (p: p5) => {
      // Use any for capture to allow pixel access properties which are missing from p5.MediaElement type definitions
      let capture: any;
      let prevPixels: number[] | null = null;
      
      // Puppet Physics State
      let puppetPos = p.createVector(0, 0);
      let targetPos = p.createVector(0, 0);
      let dancePhase = 0;
      
      // Configuration
      const GRID_SIZE = 10; // Resolution of motion detection (lower = faster)
      const THRESHOLD = 30; // Pixel diff threshold

      p.setup = () => {
        // Create canvas matching window
        const c = p.createCanvas(p.windowWidth, p.windowHeight);
        c.parent(containerRef.current!);
        
        p.pixelDensity(1);
        p.frameRate(30);

        // Setup Webcam
        capture = p.createCapture(p.VIDEO);
        capture.size(320, 240); // Process at lower res for performance
        capture.hide();

        p.colorMode(p.HSB, 360, 100, 100, 100);
        
        puppetPos = p.createVector(p.width / 2, p.height / 2);
        targetPos = p.createVector(p.width / 2, p.height / 2);
      };

      p.windowResized = () => {
        p.resizeCanvas(p.windowWidth, p.windowHeight);
      };

      // Simple Motion Detection Algorithm
      const calculateMotion = () => {
        capture.loadPixels();
        
        if (capture.pixels.length === 0) return { score: 0, x: p.width/2, y: p.height/2 };
        
        const currentPixels = capture.pixels;
        let movementSum = 0;
        let sumX = 0;
        let sumY = 0;
        let count = 0;

        // If we have a previous frame
        if (prevPixels) {
          // Iterate through pixels with a step (GRID_SIZE) for speed
          for (let y = 0; y < capture.height; y += 4) {
            for (let x = 0; x < capture.width; x += 4) {
              const i = (y * capture.width + x) * 4;
              
              const rDiff = Math.abs(currentPixels[i] - prevPixels[i]);
              const gDiff = Math.abs(currentPixels[i + 1] - prevPixels[i + 1]);
              const bDiff = Math.abs(currentPixels[i + 2] - prevPixels[i + 2]);
              
              const diff = rDiff + gDiff + bDiff;

              if (diff > THRESHOLD) {
                movementSum += diff;
                sumX += x;
                sumY += y;
                count++;
              }
            }
          }
        }

        // Store current frame for next loop (Copy efficiently)
        // Note: Using a smaller buffer or typed array copy would be faster in prod, 
        // but this is standard p5 approach.
        prevPixels = Array.from(currentPixels);

        if (count > 0) {
            // Map capture coordinates to screen coordinates
            const screenX = p.map(capture.width - (sumX / count), 0, capture.width, 0, p.width);
            const screenY = p.map(sumY / count, 0, capture.height, 0, p.height);
            
            // Normalize motion score (0 to 1)
            // 200000 is an arbitrary factor based on testing 320x240 webcam
            const score = p.constrain(movementSum / (count * 10 + 1000), 0, 1);
            
            return { score, x: screenX, y: screenY };
        }

        return { score: 0, x: p.width/2, y: p.height/2 };
      };

      p.draw = () => {
        if (!isPlaying) {
            p.background(0);
            p.fill(255);
            p.textAlign(p.CENTER);
            p.textSize(20);
            p.text("Waiting for start...", p.width/2, p.height/2);
            return;
        }

        // 1. Process Sensing
        const stats = calculateMotion();
        
        // Smooth the values using Linear Interpolation (Lerp)
        motionStats.current.score = p.lerp(motionStats.current.score, stats.score, 0.1);
        motionStats.current.x = p.lerp(motionStats.current.x, stats.x, 0.1);
        motionStats.current.y = p.lerp(motionStats.current.y, stats.y, 0.1);
        
        const intensity = motionStats.current.score; // 0 (static) to 1 (frantic)
        
        // Update Audio Engine
        audioEngine.update(intensity);

        // 2. Visuals
        // Background fades slowly to create trails
        p.background(0, 0, 0, 20); 

        // Update Puppet Position (Rubber band effect towards motion center)
        targetPos.set(motionStats.current.x, motionStats.current.y);
        puppetPos.lerp(targetPos, 0.1);

        // Draw the Puppet
        drawPuppet(p, puppetPos.x, puppetPos.y, intensity);
      };

      const drawPuppet = (p: p5, x: number, y: number, intensity: number) => {
        p.push();
        p.translate(x, y);

        // Dynamic Color: Gray (0 sat) to Rainbow (100 sat)
        const sat = p.map(intensity, 0, 0.5, 0, 100, true);
        const hue = (p.frameCount * 2) % 360;
        const bright = p.map(intensity, 0, 1, 50, 100);
        
        p.stroke(hue, sat, bright);
        p.strokeWeight(4 + intensity * 10);
        p.noFill();

        // Dance Phase logic
        dancePhase += 0.1 + (intensity * 0.5); // Sped up by motion

        // Procedural Body Parts
        const headSize = 50 + (intensity * 20);
        
        // Head
        p.fill(hue, sat, bright, 50);
        p.circle(0, 0, headSize);
        
        // Torso
        const torsoLen = 80;
        p.line(0, headSize/2, 0, headSize/2 + torsoLen);

        // Calculate limb waviness based on intensity
        const limbChaos = intensity * 1.5; 
        
        // Arms
        drawLimb(p, 0, headSize/2 + 20, -60, limbChaos, dancePhase, "left");
        drawLimb(p, 0, headSize/2 + 20, 60, limbChaos, dancePhase, "right");

        // Legs
        drawLimb(p, 0, headSize/2 + torsoLen, -40, limbChaos, dancePhase + 2, "left");
        drawLimb(p, 0, headSize/2 + torsoLen, 40, limbChaos, dancePhase + 2, "right");

        // Energy Aura (if moving fast)
        if (intensity > 0.3) {
            p.noFill();
            p.stroke(hue, sat, 100, 30);
            const radius = 150 + Math.sin(dancePhase * 5) * 50;
            p.circle(0, 0, radius);
        }

        p.pop();
      };

      const drawLimb = (
          p: p5, 
          ox: number, 
          oy: number, 
          len: number, 
          chaos: number, 
          phase: number, 
          side: "left" | "right"
      ) => {
          const elbowX = ox + Math.sin(phase) * len * (1 + chaos);
          const elbowY = oy + Math.abs(Math.cos(phase)) * len * 0.5 + (len > 0 ? 50 : -50);
          
          const handX = elbowX + Math.sin(phase * 1.5) * len;
          const handY = elbowY + Math.cos(phase * 1.5) * len;

          p.line(ox, oy, elbowX, elbowY);
          p.line(elbowX, elbowY, handX, handY);
          
          p.push();
          p.noStroke();
          p.fill(255);
          p.circle(handX, handY, 10);
          p.pop();
      };
    };

    // Initialize P5
    p5Instance.current = new p5(sketch);

    // Cleanup
    return () => {
      p5Instance.current?.remove();
    };
  }, [isPlaying]);

  return <div ref={containerRef} className="absolute inset-0 z-0" />;
};

export default Sketch;