import React from 'react';
import { motion } from 'framer-motion';
export function NeuralNetwork() {
  // Define nodes explicitly to form a halo/ring around the center, leaving center empty
  const nodes = [
  {
    id: 1,
    cx: 15,
    cy: 20,
    r: 3
  },
  {
    id: 2,
    cx: 30,
    cy: 15,
    r: 4
  },
  {
    id: 3,
    cx: 70,
    cy: 15,
    r: 3
  },
  {
    id: 4,
    cx: 85,
    cy: 25,
    r: 5
  },
  {
    id: 5,
    cx: 90,
    cy: 50,
    r: 4
  },
  {
    id: 6,
    cx: 85,
    cy: 75,
    r: 3
  },
  {
    id: 7,
    cx: 70,
    cy: 85,
    r: 4
  },
  {
    id: 8,
    cx: 30,
    cy: 85,
    r: 5
  },
  {
    id: 9,
    cx: 15,
    cy: 75,
    r: 3
  },
  {
    id: 10,
    cx: 10,
    cy: 50,
    r: 4
  },
  {
    id: 11,
    cx: 22,
    cy: 35,
    r: 2
  },
  {
    id: 12,
    cx: 78,
    cy: 35,
    r: 2
  },
  {
    id: 13,
    cx: 78,
    cy: 65,
    r: 2
  },
  {
    id: 14,
    cx: 22,
    cy: 65,
    r: 2
  }];

  // Define connections between nodes
  const connections = [
  [1, 2],
  [2, 3],
  [3, 4],
  [4, 5],
  [5, 6],
  [6, 7],
  [7, 8],
  [8, 9],
  [9, 10],
  [10, 1],
  [1, 11],
  [2, 11],
  [10, 11],
  [3, 12],
  [4, 12],
  [5, 12],
  [5, 13],
  [6, 13],
  [7, 13],
  [8, 14],
  [9, 14],
  [10, 14]];

  // Paths for moving particles
  const activePaths = [
  {
    id: 'p1',
    d: 'M 15 20 L 30 15 L 70 15 L 85 25',
    duration: 8,
    delay: 0
  },
  {
    id: 'p2',
    d: 'M 85 75 L 70 85 L 30 85 L 15 75',
    duration: 10,
    delay: 2
  },
  {
    id: 'p3',
    d: 'M 10 50 L 22 35 L 30 15',
    duration: 6,
    delay: 1
  },
  {
    id: 'p4',
    d: 'M 90 50 L 78 65 L 70 85',
    duration: 7,
    delay: 3
  }];

  return (
    <div className="absolute inset-0 z-15 pointer-events-none">
      <svg width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="node-glow">
            <feGaussianBlur stdDeviation="3" result="coloredBlur" />
            <feMerge>
              <feMergeNode in="coloredBlur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {/* Static Connections */}
        {connections.map(([n1, n2], i) => {
          const node1 = nodes.find((n) => n.id === n1);
          const node2 = nodes.find((n) => n.id === n2);
          if (!node1 || !node2) return null;
          return (
            <line
              key={`conn-${i}`}
              x1={`${node1.cx}%`}
              y1={`${node1.cy}%`}
              x2={`${node2.cx}%`}
              y2={`${node2.cy}%`}
              stroke="#7f1d1d"
              strokeWidth="1"
              opacity="0.5" />);


        })}

        {/* Active Flow Lines (Animated) */}
        {activePaths.map((path) =>
        <g key={path.id}>
            {/* Convert percentage coordinates to viewBox relative if needed, but since we use width/height 100%,
               we can't easily use pathLength with percentage coordinates in a simple way without viewBox.
               Let's use a trick: we'll render the SVG with a 1000x1000 viewBox to make coordinates absolute. */}
          </g>
        )}
      </svg>

      {/* Re-render SVG with viewBox for easier path animation */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none">
        
        {/* Active Flow Lines */}
        {activePaths.map((path) => {
          // Convert percentage string to 1000x1000 coordinates
          const d = path.d.replace(/(\d+)/g, (match) =>
          String(Number(match) * 10)
          );
          return (
            <motion.path
              key={`flow-${path.id}`}
              d={d}
              fill="none"
              stroke="#dc2626"
              strokeWidth="2"
              filter="url(#node-glow)"
              initial={{
                pathLength: 0,
                opacity: 0
              }}
              animate={{
                pathLength: [0, 1, 1],
                opacity: [0, 1, 0]
              }}
              transition={{
                duration: path.duration,
                repeat: Infinity,
                delay: path.delay,
                ease: 'easeInOut'
              }} />);


        })}
      </svg>

      {/* Nodes */}
      {nodes.map((node) =>
      <motion.div
        key={`node-${node.id}`}
        className="absolute rounded-full bg-red-600"
        style={{
          left: `${node.cx}%`,
          top: `${node.cy}%`,
          width: node.r * 2,
          height: node.r * 2,
          marginLeft: -node.r,
          marginTop: -node.r,
          boxShadow: '0 0 10px 2px rgba(220, 38, 38, 0.6)'
        }}
        animate={{
          scale: [1, 1.3, 1],
          opacity: [0.6, 1, 0.6]
        }}
        transition={{
          duration: 3 + Math.random() * 2,
          repeat: Infinity,
          delay: Math.random() * 2,
          ease: 'easeInOut'
        }} />

      )}
    </div>);

}