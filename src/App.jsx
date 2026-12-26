import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Bloom, EffectComposer, Vignette } from "@react-three/postprocessing";
import { OrbitControls, Sparkles } from "@react-three/drei";
import * as THREE from "three";

const PALETTES = {
  classic: { paper: "#fffbe9", red: "#8f0500", green: "#044529", beige: "#ffecc5", brown: "#562400", night: "#08192f", roof: "#a84d2a", laterite: "#a95f46", glow: "#ffd277" },
  moonlit: { paper: "#fffbe9", red: "#91435a", green: "#14515d", beige: "#ffecc5", brown: "#382f4f", night: "#111c42", roof: "#81545b", laterite: "#977d80", glow: "#ffe8a4" },
  candlelight: { paper: "#fffbe9", red: "#a5350b", green: "#35563d", beige: "#ffecc5", brown: "#562400", night: "#291d34", roof: "#a85026", laterite: "#bd8158", glow: "#ffd080" },
};
const TEMPLATES = [
  { id: "lanterns", name: "Lantern Lane", subtitle: "A night full of little lights", glyph: "✦" },
  { id: "moon", name: "Moonlit Christmas", subtitle: "Under one bright Christmas moon", glyph: "☾" },
  { id: "holly", name: "Home for Christmas", subtitle: "Love grows close to home", glyph: "❋" },
];
const EXTRA_TYPES = [
  { id: "tree", title: "Tree", glyph: "▲" },
  { id: "star", title: "Star", glyph: "✦" },
  { id: "snow", title: "Snowflake", glyph: "❄" },
  { id: "santa", title: "Santa", glyph: "●" },
  { id: "gifts", title: "Gifts", glyph: "▣" },
];
const STAR_POSITIONS = [[-3.1, 3.1, 1.65], [-1.25, 3.55, 1.65], [1.05, 3.5, 1.65], [3.1, 3.12, 1.65]];

function useBellSound() {
  const context = useRef(null);
  const [muted, setMuted] = useState(false);
  const play = useCallback(() => {
    if (muted) return;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return;
      context.current ||= new AudioContext();
      if (context.current.state === "suspended") context.current.resume();
      const start = context.current.currentTime;
      [659.25, 783.99, 523.25, 587.33, 659.25].forEach((frequency, index) => {
        const oscillator = context.current.createOscillator();
        const gain = context.current.createGain();
        const at = start + index * 0.14;
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, at);
        gain.gain.exponentialRampToValueAtTime(0.105, at + 0.018);
        gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.36);
        oscillator.connect(gain);
        gain.connect(context.current.destination);
        oscillator.start(at);
        oscillator.stop(at + 0.38);
      });
    } catch (error) {
      console.warn("Holiday chimes could not start.", error);
    }
  }, [muted]);
  return { muted, setMuted, play };
}

function Box({ position, size, color, materialProps = {}, ...props }) {
  return (
    <mesh position={position} castShadow receiveShadow {...props}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} {...materialProps} />
    </mesh>
  );
}

function Cross({ position, scale = 1, color = "#f3ead4" }) {
  return (
    <group position={position} scale={scale}>
      <Box position={[0, 0, 0]} size={[0.09, 0.75, 0.1]} color={color} />
      <Box position={[0, 0.13, 0.01]} size={[0.48, 0.09, 0.1]} color={color} />
    </group>
  );
}

function Window({ position, width = 0.88, height = 0.8, glow = "#ffd277" }) {
  return (
    <group position={position}>
      <Box position={[0, 0, -0.015]} size={[width + 0.18, height + 0.18, 0.09]} color="#492718" />
      <Box position={[0, 0, 0.045]} size={[width, height, 0.035]} color={glow} materialProps={{ emissive: glow, emissiveIntensity: 1.2, roughness: 0.26 }} />
      <Box position={[0, 0, 0.073]} size={[0.045, height, 0.045]} color="#63371e" />
      <Box position={[0, 0, 0.073]} size={[width, 0.045, 0.045]} color="#63371e" />
    </group>
  );
}

function Roof({ x, z, width = 7.15, depth = 4.3, y = 3.8, palette }) {
  const tileRows = [];
  for (let layer = 0; layer < 2; layer += 1) {
    for (const side of [-1, 1]) {
      const angle = side === -1 ? 0.42 : -0.42;
      for (let row = 0; row < 7; row += 1) {
        const t = (row + 0.5) / 7;
        const rowWidth = width * t + 0.54 + layer * 0.24;
        for (let column = 0; column < 13; column += 1) {
          const xx = x + side * t * width * 0.49;
          const yy = y - t * 1.48 - layer * 0.2;
          const zz = z - depth * 0.43 + (column / 12) * depth * 0.86;
          const tileX = xx + (column % 2 ? 0.02 : -0.02);
          tileRows.push(
            <Box key={`${layer}-${side}-${row}-${column}`} position={[tileX, yy, zz]} rotation={[0, 0, angle]} size={[rowWidth / 13 + 0.055, 0.13, depth / 13 + 0.04]} color={layer ? "#84391f" : palette.roof} />,
          );
        }
      }
    }
  }
  return <group>{tileRows}</group>;
}

function House({ palette }) {
  const x = -3.65;
  return (
    <group>
      <Box position={[x, -1.2, -0.25]} size={[6.3, 2.55, 2.2]} color="#d7bb8c" />
      <Box position={[x, 1.03, -0.25]} size={[5.2, 1.95, 2.0]} color="#e5d3aa" />
      <Box position={[x, -2.48, 0.45]} size={[7.1, 0.2, 3.1]} color="#704322" />
      <Box position={[x, -2.34, 1.8]} size={[6.6, 0.1, 0.15]} color="#c39758" />
      <Roof x={x} z={0.05} width={3.85} depth={4.25} y={3.15} palette={palette} />
      {[x - 3.02, x - 1.81, x - 0.6, x + 0.6, x + 1.81, x + 3.02].map((pillar, i) => (
        <group key={pillar}>
          <Box position={[pillar, -1.26, 1.73]} size={[0.18, 2.25, 0.18]} color="#60391f" />
          <Box position={[pillar, -0.12, 1.73]} size={[0.32, 0.1, 0.29]} color="#b9854a" />
        </group>
      ))}
      <Box position={[x, -0.18, 1.8]} size={[6.35, 0.08, 0.13]} color="#60391f" />
      <Window position={[x - 2.1, -1.08, 0.91]} width={0.82} height={0.93} glow={palette.glow} />
      <Window position={[x, -1.08, 0.91]} width={0.82} height={0.93} glow={palette.glow} />
      <Window position={[x + 2.05, -1.08, 0.91]} width={0.82} height={0.93} glow={palette.glow} />
      <Window position={[x - 1.35, 1.07, 0.84]} width={0.95} height={0.92} glow={palette.glow} />
      <Window position={[x + 1.35, 1.07, 0.84]} width={0.95} height={0.92} glow={palette.glow} />
      <Box position={[x - 3.35, -0.7, -0.25]} size={[0.22, 3.55, 2.6]} color="#71411f" />
      <Box position={[x + 3.35, -0.7, -0.25]} size={[0.22, 3.55, 2.6]} color="#71411f" />
      <Box position={[x, 1.5, -0.25]} size={[6.8, 0.18, 2.65]} color="#784325" />
      <Box position={[x, 1.61, -0.25]} size={[6.95, 0.11, 2.74]} color="#be8747" />
      <Box position={[x - 0.2, 0.24, 1.96]} size={[1.05, 1.52, 0.18]} color="#70411f" />
      <Box position={[x - 0.2, 0.24, 2.07]} size={[0.77, 1.28, 0.07]} color="#ad7441" />
      <Box position={[x - 0.2, 0.24, 2.12]} size={[0.07, 1.2, 0.04]} color="#4d2e1b" />
      <Box position={[x - 0.2, 0.24, 2.12]} size={[0.72, 0.07, 0.04]} color="#4d2e1b" />
      {Array.from({ length: 10 }, (_, i) => (
        <mesh key={`bulb-${i}`} position={[x - 3 + i * 0.67, -0.13 + Math.sin(i / 9 * Math.PI) * 0.32, 1.82]}>
          <sphereGeometry args={[0.055, 10, 10]} />
          <meshStandardMaterial color="#ffe7a4" emissive="#ffc452" emissiveIntensity={2.2} />
        </mesh>
      ))}
    </group>
  );
}

function Church({ palette }) {
  const x = 6.1;
  return (
    <group>
      <Box position={[x, -1.45, -0.4]} size={[2.85, 2.25, 2.35]} color="#f0e9d8" />
      <mesh position={[x, -0.25, -0.4]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[2.03, 1.4, 4]} />
        <meshStandardMaterial color="#e9deca" />
      </mesh>
      <Box position={[x + 0.83, 1.0, -0.25]} size={[0.82, 3.25, 1.1]} color="#fff4df" />
      <mesh position={[x + 0.83, 2.82, -0.25]}>
        <coneGeometry args={[0.67, 1.05, 4]} />
        <meshStandardMaterial color="#e6d9c2" />
      </mesh>
      <Cross position={[x + 0.83, 3.58, 0.34]} scale={0.75} />
      <mesh position={[x, -1.65, 0.8]}>
        <shapeGeometry args={[churchDoorShape()]} />
        <meshStandardMaterial color="#42291f" />
      </mesh>
      <Box position={[x, -1.79, 0.82]} size={[0.82, 1.42, 0.1]} color="#39261f" />
      {Array.from({ length: 17 }, (_, i) => {
        const angle = (i / 16) * Math.PI * 2;
        return (
          <mesh key={i} position={[x + 1.65 * Math.cos(angle), -0.32 + 0.74 * Math.sin(angle), 1.08]}>
            <sphereGeometry args={[0.055, 8, 8]} />
            <meshStandardMaterial color={i % 3 ? "#ffe8a1" : "#f08c62"} emissive={i % 3 ? "#ffd46b" : "#db5129"} emissiveIntensity={2.1} />
          </mesh>
        );
      })}
      <mesh position={[x - 1.34, -0.73, 0.82]}>
        <sphereGeometry args={[0.065, 8, 8]} />
        <meshStandardMaterial color="#ffc34c" emissive="#ffb22e" emissiveIntensity={1.7} />
      </mesh>
      <pointLight position={[x, 0.4, 2]} color={palette.glow} intensity={3} distance={5} />
    </group>
  );
}

function churchDoorShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-0.49, -0.9);
  shape.lineTo(-0.49, 0.12);
  shape.quadraticCurveTo(0, 1, 0.49, 0.12);
  shape.lineTo(0.49, -0.9);
  shape.closePath();
  return shape;
}

function Palm({ position, scale = 1, lean = 1 }) {
  const fronds = Array.from({ length: 9 }, (_, i) => (i / 9) * Math.PI * 2);
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 1.25, 0]} rotation={[0, 0, -lean * 0.05]} castShadow>
        <cylinderGeometry args={[0.12, 0.32, 4.7, 9]} />
        <meshStandardMaterial color="#513a2b" />
      </mesh>
      <mesh position={[0, 3.58, 0]}>
        <sphereGeometry args={[0.28, 12, 8]} />
        <meshStandardMaterial color="#27452d" />
      </mesh>
      {fronds.map((angle, i) => (
        <group key={i} rotation={[0, angle, lean * (i % 2 ? 0.1 : -0.1)]}>
          <mesh position={[0.85, 3.65, 0]} rotation={[0, 0, -0.32]}>
            <coneGeometry args={[0.16, 1.95, 6]} />
            <meshStandardMaterial color={i % 2 ? "#27583a" : "#1d4a36"} />
          </mesh>
          {[-1, 1].map((side) => (
            <mesh key={side} position={[0.82, 3.48 + side * 0.25, 0]} rotation={[0, 0, side * 0.32]}>
              <coneGeometry args={[0.045, 1.2, 4]} />
              <meshStandardMaterial color="#306341" />
            </mesh>
          ))}
        </group>
      ))}
    </group>
  );
}

function Person({ position, coat = "#8f0500", cap = true, scale = 1, waving = false }) {
  const rightArm = useRef();
  useFrame(({ clock }) => {
    if (rightArm.current) rightArm.current.rotation.z = waving ? Math.sin(clock.elapsedTime * 5 + position[0]) * 0.62 - 0.65 : -0.16;
  });
  return (
    <group position={position} scale={scale}>
      <mesh position={[0, 0.61, 0]} castShadow>
        <coneGeometry args={[0.34, 1.17, 8]} />
        <meshStandardMaterial color={coat} roughness={0.82} />
      </mesh>
      <mesh position={[0, 1.38, 0.03]}>
        <sphereGeometry args={[0.25, 14, 12]} />
        <meshStandardMaterial color="#d4a37a" />
      </mesh>
      <mesh position={[0, 1.48, 0.03]}>
        <sphereGeometry args={[0.255, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshStandardMaterial color="#3a271f" />
      </mesh>
      {cap && (
        <group position={[0, 1.61, 0.04]}>
          <mesh rotation={[0, 0, 0.08]}>
            <coneGeometry args={[0.3, 0.35, 7]} />
            <meshStandardMaterial color="#a90905" />
          </mesh>
          <mesh position={[0, -0.13, 0]}>
            <torusGeometry args={[0.25, 0.055, 6, 12]} />
            <meshStandardMaterial color="#fff4dd" />
          </mesh>
          <mesh position={[0.14, 0.14, 0]}>
            <sphereGeometry args={[0.07, 8, 8]} />
            <meshStandardMaterial color="#fff7e6" />
          </mesh>
        </group>
      )}
      <Box position={[-0.1, -0.13, 0]} size={[0.09, 0.4, 0.13]} color="#55331f" />
      <Box position={[0.1, -0.13, 0]} size={[0.09, 0.4, 0.13]} color="#55331f" />
      <group ref={rightArm} position={[0.2, 0.9, 0]}>
        <Box position={[0.28, -0.22, 0]} size={[0.58, 0.13, 0.13]} color={coat} />
        <mesh position={[0.58, -0.25, 0]}>
          <sphereGeometry args={[0.09, 8, 8]} />
          <meshStandardMaterial color="#d4a37a" />
        </mesh>
      </group>
      <Box position={[-0.3, 0.7, 0]} size={[0.55, 0.13, 0.13]} rotation={[0, 0, 0.2]} color={coat} />
    </group>
  );
}

function Lantern({ position, color, lit, onClick }) {
  return (
    <group position={position} onClick={(event) => { event.stopPropagation(); onClick(); }} onPointerOver={(event) => { event.stopPropagation(); document.body.style.cursor = "pointer"; }} onPointerOut={() => { document.body.style.cursor = ""; }}>
      <mesh>
        <dodecahedronGeometry args={[0.48, 0]} />
        <meshStandardMaterial color={color} roughness={0.52} metalness={0.08} />
      </mesh>
      <mesh scale={1.04}>
        <dodecahedronGeometry args={[0.48, 0]} />
        <meshBasicMaterial color="#ffe7b0" wireframe transparent opacity={0.75} />
      </mesh>
      {Array.from({ length: 10 }, (_, i) => {
        const theta = (i / 10) * Math.PI * 2;
        return (
          <mesh key={i} position={[Math.cos(theta) * 0.23, Math.sin(theta) * 0.23, 0.33]}>
            <sphereGeometry args={[0.033, 8, 8]} />
            <meshStandardMaterial color={lit ? "#fff5c7" : "#f4d38b"} emissive={lit ? "#fff0a1" : "#f7b83f"} emissiveIntensity={lit ? 3.2 : 0.7} />
          </mesh>
        );
      })}
      <mesh position={[0, 0, 0.27]}>
        <sphereGeometry args={[0.21, 12, 12]} />
        <meshBasicMaterial color={lit ? "#fff2bc" : "#efb451"} transparent opacity={lit ? 0.76 : 0.16} />
      </mesh>
      {lit && <pointLight color="#ffe6a1" intensity={1.5} distance={3.5} />}
      <mesh position={[0, 0.63, 0]}>
        <cylinderGeometry args={[0.018, 0.018, 0.38, 6]} />
        <meshStandardMaterial color="#d8b677" />
      </mesh>
    </group>
  );
}

function Gear({ position, radius, teeth, color, speed, active }) {
  const ref = useRef();
  useFrame((_, delta) => { if (ref.current && active) ref.current.rotation.z += delta * speed; });
  return (
    <group ref={ref} position={position}>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.7, radius * 0.7, 0.12, teeth]} />
        <meshStandardMaterial color={color} metalness={0.72} roughness={0.3} />
      </mesh>
      {Array.from({ length: teeth }, (_, i) => {
        const a = (i / teeth) * Math.PI * 2;
        return (
          <Box key={i} position={[Math.cos(a) * radius * 0.85, Math.sin(a) * radius * 0.85, 0]} size={[radius * 0.3, 0.12, 0.12]} rotation={[0, 0, a]} color={color} materialProps={{ metalness: 0.72, roughness: 0.3 }} />
        );
      })}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[radius * 0.16, radius * 0.16, 0.16, 12]} />
        <meshStandardMaterial color="#f2ca75" metalness={0.78} />
      </mesh>
    </group>
  );
}

function Crank({ onWind, onDragState, onGesture, turn }) {
  const crankRef = useRef();
  const drag = useRef(false);
  useEffect(() => { if (crankRef.current) crankRef.current.rotation.z = turn; }, [turn]);
  return (
    <group position={[2.45, -2.42, 0.7]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.18, 0.18, 0.22, 14]} />
        <meshStandardMaterial color="#d6aa59" metalness={0.75} />
      </mesh>
      <group ref={crankRef}>
        <Box position={[0.43, 0, 0]} size={[0.88, 0.12, 0.12]} color="#d4a84e" materialProps={{ metalness: 0.72 }} />
        <mesh
          position={[0.86, 0, 0]}
          onPointerDown={(event) => {
            event.stopPropagation();
            event.target.setPointerCapture(event.pointerId);
            drag.current = true;
            onDragState(true);
            onGesture();
          }}
          onPointerMove={(event) => {
            if (!drag.current) return;
            event.stopPropagation();
            const movement = event.nativeEvent.movementX || 6;
            onWind(movement);
          }}
          onPointerUp={(event) => {
            event.stopPropagation();
            drag.current = false;
            onDragState(false);
          }}
          onPointerCancel={() => { drag.current = false; onDragState(false); }}
          onPointerOver={() => { document.body.style.cursor = "grab"; }}
          onPointerOut={() => { document.body.style.cursor = ""; }}
        >
          <sphereGeometry args={[0.2, 14, 12]} />
          <meshStandardMaterial color="#b77b35" roughness={0.34} metalness={0.2} />
        </mesh>
      </group>
    </group>
  );
}

function Snow({ swishing }) {
  const points = useMemo(() => Array.from({ length: 150 }, (_, i) => {
    const theta = i * 2.39996;
    const y = 1 - 2 * ((i * 0.61803398875) % 1);
    const radius = 2.68 * Math.cbrt((i * 0.754877666) % 1);
    const ring = Math.sqrt(1 - y * y);
    return {
      x: Math.cos(theta) * ring * radius,
      y: y * radius,
      z: Math.sin(theta) * ring * radius,
      speed: 0.12 + ((i * 17) % 40) / 100,
    };
  }), []);
  const flakes = useRef([]);
  useFrame((_, delta) => {
    flakes.current.forEach((flake, i) => {
      if (!flake) return;
      flake.position.y -= delta * points[i].speed * (swishing ? 2.5 : 1);
      flake.position.x += Math.sin(performance.now() * 0.001 + i) * delta * (swishing ? 0.75 : 0.12);
      const radius = Math.hypot(flake.position.x, flake.position.y, flake.position.z);
      if (radius > 2.75 || flake.position.y < -2.5) flake.position.set(points[i].x, 2.3 + (i % 8) * 0.06, points[i].z);
    });
  });
  return (
    <group>
      {points.map((point, i) => (
        <mesh key={i} ref={(node) => { flakes.current[i] = node; }} position={[point.x, point.y, point.z]}>
          <sphereGeometry args={[0.018 + (i % 3) * 0.004, 5, 5]} />
          <meshBasicMaterial color="#fffdf3" transparent opacity={0.84} />
        </mesh>
      ))}
    </group>
  );
}

function SnowGlobe({ palette, winding, crank, onWind, onDragState, onGesture, swishing }) {
  const sphereMat = useRef();
  useFrame((_, delta) => {
    if (sphereMat.current) sphereMat.current.opacity = 0.11 + Math.sin(performance.now() * 0.00035) * 0.012;
  });
  return (
    <group>
      <mesh position={[0, 0, 0]} castShadow>
        <sphereGeometry args={[3.15, 48, 40]} />
        <meshPhysicalMaterial ref={sphereMat} color="#c9e8ef" transmission={0.64} thickness={0.22} roughness={0.04} transparent opacity={0.12} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, -0.08]}>
        <torusGeometry args={[3.08, 0.055, 10, 88]} />
        <meshStandardMaterial color="#e5bc69" metalness={0.8} roughness={0.24} />
      </mesh>
      <group position={[0, -0.22, 0]}>
        <group scale={0.3}>
          <LaneWorld palette={palette} stars={[true, true, true, true]} allLit={false} miniature />
        </group>
      </group>
      <Snow swishing={swishing} />
      <mesh position={[0, 0.05, -0.22]}>
        <sphereGeometry args={[3.13, 40, 32]} />
        <meshBasicMaterial color="#d7f0f3" side={THREE.BackSide} transparent opacity={0.07} />
      </mesh>
      <mesh position={[0, -3.25, 0]} castShadow>
        <cylinderGeometry args={[3.05, 3.17, 0.72, 10]} />
        <meshStandardMaterial color="#6e3c1f" roughness={0.34} />
      </mesh>
      <mesh position={[0, -2.91, 0]} castShadow>
        <cylinderGeometry args={[3.08, 3.08, 0.18, 10]} />
        <meshStandardMaterial color="#c28b48" roughness={0.32} metalness={0.15} />
      </mesh>
      <mesh position={[0, -3.67, 0]} castShadow>
        <cylinderGeometry args={[3.28, 3.28, 0.25, 10]} />
        <meshStandardMaterial color="#532d18" roughness={0.37} />
      </mesh>
      <mesh position={[0, -3.75, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.97, 0.045, 8, 48]} />
        <meshStandardMaterial color="#d4a85c" metalness={0.72} />
      </mesh>
      <Box position={[0, -3.25, 3.09]} size={[2.6, 1.08, 0.16]} color="#4e2c1a" />
      <Box position={[0, -3.25, 3.19]} size={[2.36, 0.84, 0.06]} color="#151d22" />
      <Gear position={[-0.65, -3.25, 3.25]} radius={0.36} teeth={12} color="#c78f40" active={winding} speed={4} />
      <Gear position={[0.1, -3.14, 3.27]} radius={0.27} teeth={10} color="#dfb95d" active={winding} speed={-5.2} />
      <Gear position={[0.67, -3.36, 3.28]} radius={0.2} teeth={9} color="#a56b33" active={winding} speed={6} />
      <Crank onWind={onWind} onDragState={onDragState} onGesture={onGesture} turn={crank} />
    </group>
  );
}

function WallAndGate({ palette, gateOpen, onGateOpen, onGesture }) {
  const leftGate = useRef();
  const rightGate = useRef();
  useFrame((_, delta) => {
    const target = gateOpen ? 1.17 : 0;
    if (leftGate.current) leftGate.current.rotation.y = THREE.MathUtils.damp(leftGate.current.rotation.y, target, 2.8, delta);
    if (rightGate.current) rightGate.current.rotation.y = THREE.MathUtils.damp(rightGate.current.rotation.y, -target, 2.8, delta);
  });
  const wallBlocks = [];
  for (let i = 0; i < 28; i += 1) {
    const x = -9.5 + i * 0.7;
    if (x > -2.2 && x < 2.2) continue;
    wallBlocks.push(<Box key={i} position={[x, -2.03, 3.1]} size={[0.69, 0.74 + ((i % 3) * 0.06), 0.4]} color={palette.laterite} />);
    if (i % 3 === 0) wallBlocks.push(<Box key={`cap-${i}`} position={[x, -1.6, 3.1]} size={[0.72, 0.11, 0.45]} color="#704b39" />);
  }
  return (
    <group>
      {wallBlocks}
      {[-2.25, 2.25].map((x) => <Box key={x} position={[x, -1.4, 3.07]} size={[0.42, 2.4, 0.53]} color="#81513d" />)}
      <group ref={leftGate} position={[-2.05, -2.62, 3.24]} onClick={(event) => { if (!gateOpen) { event.stopPropagation(); onGesture(); onGateOpen(); } }}>
        <Box position={[0.94, 0.95, 0]} size={[1.88, 1.86, 0.1]} color="#202723" materialProps={{ metalness: 0.75, roughness: 0.36 }} />
        {Array.from({ length: 8 }, (_, i) => <Box key={i} position={[0.16 + i * 0.22, 0.94, 0.07]} size={[0.045, 1.83, 0.055]} color="#bd9b58" materialProps={{ metalness: 0.68 }} />)}
        <Box position={[0.94, 1.9, 0.07]} size={[1.94, 0.09, 0.08]} color="#d1af69" />
      </group>
      <group ref={rightGate} position={[2.05, -2.62, 3.24]}>
        <Box position={[-0.94, 0.95, 0]} size={[1.88, 1.86, 0.1]} color="#202723" materialProps={{ metalness: 0.75, roughness: 0.36 }} />
        {Array.from({ length: 8 }, (_, i) => <Box key={i} position={[-0.16 - i * 0.22, 0.94, 0.07]} size={[0.045, 1.83, 0.055]} color="#bd9b58" materialProps={{ metalness: 0.68 }} />)}
        <Box position={[-0.94, 1.9, 0.07]} size={[1.94, 0.09, 0.08]} color="#d1af69" />
      </group>
    </group>
  );
}

function Nativity({ position }) {
  return (
    <group position={position}>
      <Box position={[0, -1.76, 0]} size={[2.5, 0.18, 1.2]} color="#9d6a35" />
      {[-1.02, 0, 1.02].map((x) => <Box key={x} position={[x, -0.54, -0.05]} size={[0.1, 2.25, 0.1]} color="#70411f" />)}
      <mesh position={[0, 0.54, -0.08]} rotation={[0, 0, Math.PI / 2]}>
        <coneGeometry args={[1.42, 2.55, 3]} />
        <meshStandardMaterial color="#79502b" />
      </mesh>
      {Array.from({ length: 25 }, (_, i) => (
        <mesh key={i} position={[-1.12 + (i % 9) * 0.28, 0.65 - Math.floor(i / 9) * 0.2, 0.62]} rotation={[0, 0, ((i % 3) - 1) * 0.12]}>
          <cylinderGeometry args={[0.018, 0.025, 0.5, 4]} />
          <meshStandardMaterial color={i % 2 ? "#bc8d4b" : "#d1a55d"} />
        </mesh>
      ))}
      <mesh position={[0, -1.3, 0.65]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.12, 0.16, 0.72, 8]} />
        <meshStandardMaterial color="#dfc38d" />
      </mesh>
      <mesh position={[0, -0.91, 0.7]}>
        <sphereGeometry args={[0.15, 10, 8]} />
        <meshStandardMaterial color="#d7a47a" />
      </mesh>
      <mesh position={[-0.48, -0.7, 0.68]}>
        <sphereGeometry args={[0.24, 12, 10]} />
        <meshStandardMaterial color="#354a87" />
      </mesh>
      <mesh position={[0.48, -0.68, 0.68]}>
        <sphereGeometry args={[0.24, 12, 10]} />
        <meshStandardMaterial color="#9e553c" />
      </mesh>
      <mesh position={[-1.37, -1.33, 0.7]}>
        <sphereGeometry args={[0.28, 10, 8]} />
        <meshStandardMaterial color="#eee0c4" />
      </mesh>
      <mesh position={[-1.58, -1.17, 0.7]}>
        <sphereGeometry args={[0.13, 8, 6]} />
        <meshStandardMaterial color="#eee0c4" />
      </mesh>
      <mesh position={[1.34, -1.32, 0.68]}>
        <sphereGeometry args={[0.29, 10, 8]} />
        <meshStandardMaterial color="#77604b" />
      </mesh>
      <mesh position={[1.58, -1.15, 0.7]}>
        <sphereGeometry args={[0.14, 8, 6]} />
        <meshStandardMaterial color="#77604b" />
      </mesh>
      {[-1.45, 1.31, 1.52].map((x) => <Box key={x} position={[x, -1.65, 0.75]} size={[0.06, 0.3, 0.06]} color="#493526" />)}
    </group>
  );
}

function Guitar({ position }) {
  return (
    <group position={position} rotation={[0, 0, -0.4]}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.3, 12, 10]} />
        <meshStandardMaterial color="#8c4c24" />
      </mesh>
      <Box position={[0.3, 0.35, 0]} size={[0.12, 0.75, 0.11]} color="#a87942" />
      <mesh position={[0, 0, 0.26]}>
        <sphereGeometry args={[0.07, 8, 8]} />
        <meshStandardMaterial color="#432c1b" />
      </mesh>
      <Box position={[0.3, 0.34, 0.08]} size={[0.02, 0.78, 0.02]} color="#f4dda9" />
    </group>
  );
}

function CarolParty({ allLit }) {
  const paperRef = useRef();
  useFrame(({ clock }) => {
    if (paperRef.current && allLit) paperRef.current.rotation.z = Math.sin(clock.elapsedTime * 5) * 0.15;
  });
  return (
    <group>
      <Person position={[-1.7, -2.55, 1.58]} scale={0.83} coat="#9b211b" cap />
      <Person position={[-0.35, -2.55, 1.58]} scale={0.8} coat="#285742" cap />
      <Person position={[1.0, -2.55, 1.58]} scale={0.82} coat="#c18a32" cap />
      <Guitar position={[-1.35, -1.52, 2.02]} />
      <mesh position={[-0.04, -1.81, 2.01]}>
        <torusGeometry args={[0.19, 0.045, 8, 16]} />
        <meshStandardMaterial color="#d5aa55" metalness={0.5} />
      </mesh>
      <mesh ref={paperRef} position={[1.24, -1.63, 2]}>
        <boxGeometry args={[0.36, 0.46, 0.04]} />
        <meshStandardMaterial color="#eee1c0" />
      </mesh>
      <Person position={[2.32, -2.53, 1.55]} scale={1.02} coat="#a80d08" cap />
      <Box position={[2.78, -1.17, 1.83]} size={[0.07, 1.64, 0.07]} color="#be994c" />
      <mesh position={[2.78, -0.33, 1.83]}>
        <sphereGeometry args={[0.14, 10, 10]} />
        <meshStandardMaterial color="#f2cc71" metalness={0.55} emissive="#b37f23" emissiveIntensity={0.4} />
      </mesh>
      <Box position={[2.9, -2.1, 1.8]} size={[0.38, 0.42, 0.35]} color="#8f0500" />
      <Box position={[3.33, -2.13, 1.79]} size={[0.37, 0.36, 0.34]} color="#044529" />
      <Box position={[3.1, -1.9, 1.8]} size={[0.05, 0.5, 0.36]} color="#edc766" />
    </group>
  );
}

function VerandaFamily({ allLit }) {
  return (
    <group>
      <Person position={[-6.2, -2.42, 2.02]} scale={0.74} coat="#164d3b" cap={false} waving={allLit} />
      <Person position={[-5.15, -2.42, 2.02]} scale={0.73} coat="#8f3428" cap={false} waving={allLit} />
      <Person position={[-4.12, -2.45, 2.02]} scale={0.62} coat="#d2a447" cap={false} waving={allLit} />
      <Box position={[-2.85, -2.16, 2.44]} size={[1.22, 0.12, 0.62]} color="#633d23" />
      <Box position={[-3.3, -2.43, 2.56]} size={[0.08, 0.47, 0.08]} color="#633d23" />
      <Box position={[-2.4, -2.43, 2.56]} size={[0.08, 0.47, 0.08]} color="#633d23" />
      <mesh position={[-2.85, -2.04, 2.48]}>
        <cylinderGeometry args={[0.26, 0.2, 0.18, 12]} />
        <meshStandardMaterial color="#7b2c1d" />
      </mesh>
      <mesh position={[-2.85, -1.92, 2.48]}>
        <cylinderGeometry args={[0.24, 0.24, 0.08, 12]} />
        <meshStandardMaterial color="#d8b36c" />
      </mesh>
      <Box position={[-2.35, -1.9, 2.48]} size={[0.16, 0.28, 0.18]} color="#71140f" />
      <mesh position={[-2.35, -1.73, 2.48]}>
        <cylinderGeometry args={[0.06, 0.06, 0.08, 10]} />
        <meshStandardMaterial color="#d5a548" />
      </mesh>
    </group>
  );
}

function LanternString({ stars, onLight, palette }) {
  return (
    <group>
      <mesh position={[0, 3.04, 0.65]} rotation={[0, 0, 0.03]}>
        <cylinderGeometry args={[0.025, 0.025, 8.3, 5]} />
        <meshStandardMaterial color="#bd995d" />
      </mesh>
      {STAR_POSITIONS.map((position, i) => (
        <Lantern key={i} position={position} color={i % 2 ? "#fff0d4" : palette.red} lit={stars[i]} onClick={() => onLight(i)} />
      ))}
      {Array.from({ length: 21 }, (_, i) => {
        const x = -4.1 + i * 0.41;
        const y = 3.0 + Math.sin((i / 20) * Math.PI) * 0.34;
        return (
          <mesh key={i} position={[x, y, 0.94]}>
            <sphereGeometry args={[0.035, 8, 8]} />
            <meshStandardMaterial color={i % 4 ? "#ffe6a3" : "#ff9d76"} emissive={i % 4 ? "#ffcc66" : "#f4734f"} emissiveIntensity={1.9} />
          </mesh>
        );
      })}
    </group>
  );
}

function ExtraDecor({ item, onMove, onSelect, selected, palette }) {
  const makeMove = (event) => {
    event.stopPropagation();
    onMove(item.id, [event.point.x, event.point.y, item.position[2]]);
  };
  const common = {
    onPointerDown: (event) => { event.stopPropagation(); event.target.setPointerCapture(event.pointerId); onSelect(item.id); },
    onPointerMove: (event) => { if (event.buttons) makeMove(event); },
    onClick: (event) => { event.stopPropagation(); onSelect(item.id); },
  };
  const outline = selected ? "#ffe8a2" : undefined;
  return (
    <group position={item.position} {...common}>
      {item.type === "tree" && <group>
        {[0, 1, 2].map((row) => <mesh key={row} position={[0, row * 0.45, 0]}><coneGeometry args={[0.72 - row * 0.14, 1.05, 7]} /><meshStandardMaterial color={palette.green} emissive={outline} emissiveIntensity={selected ? 0.3 : 0} /></mesh>)}
        <Box position={[0, -0.76, 0]} size={[0.25, 0.52, 0.25]} color="#72421f" />
      </group>}
      {item.type === "star" && <mesh {...common}><dodecahedronGeometry args={[0.46, 0]} /><meshStandardMaterial color="#f1c763" emissive="#f1b643" emissiveIntensity={1.1} /></mesh>}
      {item.type === "snow" && <mesh {...common}><octahedronGeometry args={[0.39, 0]} /><meshStandardMaterial color="#f6fbff" emissive="#d4efff" emissiveIntensity={0.32} /></mesh>}
      {item.type === "santa" && <Person position={[0, -1.1, 0]} scale={0.77} coat="#a80906" cap />}
      {item.type === "gifts" && <group>
        <Box position={[-0.24, 0, 0]} size={[0.6, 0.6, 0.55]} color={palette.red} />
        <Box position={[0.34, -0.12, 0.02]} size={[0.53, 0.42, 0.52]} color={palette.green} />
        <Box position={[-0.24, 0, 0.29]} size={[0.1, 0.61, 0.03]} color="#edc969" />
      </group>}
    </group>
  );
}

function LaneWorld({ palette, stars, onLight = () => {}, gateOpen = true, onGateOpen = () => {}, onGesture = () => {}, allLit, extras = [], onMoveExtra = () => {}, onSelectExtra = () => {}, selectedExtra, swishing, miniature = false }) {
  return (
    <group>
      {!miniature && <>
        <mesh position={[0, -2.8, 0.1]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[70, 45]} />
          <meshStandardMaterial color="#263b38" />
        </mesh>
        <mesh position={[0, 0.4, -10]}>
          <sphereGeometry args={[50, 24, 16]} />
          <meshBasicMaterial color={palette.night} side={THREE.BackSide} />
        </mesh>
        <mesh position={[8.4, 5.2, -4]}>
          <sphereGeometry args={[1.03, 28, 22]} />
          <meshBasicMaterial color="#fff0bd" />
        </mesh>
        <mesh position={[8.8, 5.35, -3.87]}>
          <sphereGeometry args={[0.95, 24, 20]} />
          <meshBasicMaterial color={palette.night} />
        </mesh>
        <pointLight position={[8.1, 5.1, 1]} color={palette.glow} intensity={3.4} distance={18} />
        <Sparkles count={105} scale={[25, 14, 4]} size={2.6} speed={0.08} color="#fff0c8" opacity={0.8} position={[0, 2, -4]} />
      </>}
      <House palette={palette} />
      <Church palette={palette} />
      <Palm position={[-9.2, -2.45, -1]} scale={1.15} lean={-1} />
      <Palm position={[9.8, -2.45, -1]} scale={1.1} lean={1} />
      <WallAndGate palette={palette} gateOpen={gateOpen} onGateOpen={onGateOpen} onGesture={onGesture} />
      <LanternString stars={stars} onLight={onLight} palette={palette} />
      <Nativity position={[4.0, -0.02, -0.4]} />
      <CarolParty allLit={allLit} />
      <VerandaFamily allLit={allLit} />
      <mesh position={[0, -2.58, 3.4]}>
        <planeGeometry args={[1.6, 0.9]} />
        <meshBasicMaterial color="#d4bf9a" transparent opacity={swishing ? 0.42 : 0} />
      </mesh>
      {extras.map((item) => <ExtraDecor key={item.id} item={item} onMove={onMoveExtra} onSelect={onSelectExtra} selected={selectedExtra === item.id} palette={palette} />)}
    </group>
  );
}

function Sky({ color }) {
  const stars = useMemo(() => Array.from({ length: 100 }, (_, i) => [
    ((i * 73) % 200) / 10 - 10,
    ((i * 47) % 120) / 10 + 3,
    -6 - (i % 5),
  ]), []);
  return (
    <group>
      {stars.map((position, i) => (
        <mesh key={i} position={position}>
          <sphereGeometry args={[i % 9 === 0 ? 0.035 : 0.018, 6, 6]} />
          <meshBasicMaterial color={i % 7 === 0 ? "#ffe9ad" : color} transparent opacity={0.3 + (i % 5) * 0.12} />
        </mesh>
      ))}
      <Sparkles count={48} scale={[28, 15, 8]} size={4} speed={0.13} color="#ffe7a8" opacity={0.4} />
    </group>
  );
}

function Scene({ phase, palette, stars, onLight, allLit, gateOpen, onGateOpen, onGesture, winding, crank, onWind, onCrankDrag, draggingCrank, swishing, extras, onMoveExtra, onSelectExtra, selectedExtra, onDiveComplete, reducedMotion }) {
  const laneRef = useRef();
  const globeRef = useRef();
  const diveStart = useRef(null);
  const diveDone = useRef(false);
  const { camera } = useThree();
  const sceneIsGlobe = phase === "loading" || phase === "globe" || phase === "dive";
  const laneVisible = phase === "lane" || phase === "card";
  useFrame((state, delta) => {
    if (phase === "dive") {
      if (reducedMotion) {
        if (globeRef.current) globeRef.current.visible = false;
        if (laneRef.current) { laneRef.current.visible = true; laneRef.current.scale.setScalar(1); }
        camera.position.set(0, 2.3, 17);
        camera.lookAt(0, 0.4, 0);
        if (!diveDone.current) { diveDone.current = true; onDiveComplete(); }
        return;
      }
      if (diveStart.current === null && !diveDone.current) diveStart.current = state.clock.elapsedTime;
      const p = diveDone.current ? 1 : Math.min(1, (state.clock.elapsedTime - diveStart.current) / 1.45);
      const eased = p * p * (3 - 2 * p);
      camera.position.set(0, 0.6 + eased * 1.65, 16 - Math.sin(Math.PI * eased) * 11);
      camera.lookAt(0, 0.55, 0);
      if (globeRef.current) {
        globeRef.current.scale.setScalar(Math.max(0.001, 1 - eased * 1.7));
        globeRef.current.visible = p < 0.7;
      }
      if (laneRef.current) {
        laneRef.current.visible = p > 0.36;
        laneRef.current.scale.setScalar(0.01 + Math.max(0, eased - 0.34) * 1.52);
      }
      if (p >= 1) {
        diveStart.current = null;
        if (!diveDone.current) { diveDone.current = true; onDiveComplete(); }
      }
    } else {
      diveStart.current = null;
      diveDone.current = false;
      if (globeRef.current) { globeRef.current.visible = sceneIsGlobe; globeRef.current.scale.setScalar(1); }
      if (laneRef.current) {
        laneRef.current.visible = laneVisible;
        laneRef.current.scale.setScalar(phase === "card" ? 0.18 : 1);
        laneRef.current.position.set(0, phase === "card" ? 1.7 : 0, 0);
      }
      const target = phase === "globe" || phase === "loading" ? new THREE.Vector3(0, 0, 16) : new THREE.Vector3(0, 2.3, 17);
      camera.position.lerp(target, 1 - Math.exp(-delta * 2.8));
      camera.lookAt(0, phase === "globe" || phase === "loading" ? -0.1 : 0.4, 0);
    }
    if (laneRef.current && phase === "lane" && allLit) {
      laneRef.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.32) * 0.012;
    }
  });
  return (
    <>
      <color attach="background" args={[palette.night]} />
      <ambientLight intensity={0.75} color="#c9d7ed" />
      <hemisphereLight args={["#d7e4ff", "#45321e", 1.15]} />
      <directionalLight position={[-6, 8, 7]} intensity={2.15} color="#fff0c8" castShadow shadow-mapSize={[1024, 1024]} />
      <pointLight position={[-1, 2, 8]} intensity={1.35} color={palette.glow} distance={22} />
      <Sky color="#e2e8fa" />
      <group ref={globeRef} visible={sceneIsGlobe}>
        <SnowGlobe palette={palette} winding={winding} crank={crank} onWind={onWind} onDragState={onCrankDrag} onGesture={onGesture} swishing={swishing} />
      </group>
      <group ref={laneRef} visible={laneVisible}>
        <LaneWorld palette={palette} stars={stars} onLight={onLight} gateOpen={gateOpen} onGateOpen={onGateOpen} onGesture={onGesture} allLit={allLit} extras={extras} onMoveExtra={onMoveExtra} onSelectExtra={onSelectExtra} selectedExtra={selectedExtra} swishing={swishing} miniature={phase === "card"} />
      </group>
      {phase === "card" && (
        <group position={[0, 1.7, -0.45]}>
          <mesh>
            <boxGeometry args={[10.8, 6.05, 0.13]} />
            <meshStandardMaterial color={palette.paper} roughness={0.93} />
          </mesh>
          <mesh position={[0, 0, 0.08]}>
            <boxGeometry args={[10.55, 5.8, 0.025]} />
            <meshStandardMaterial color={palette.beige} roughness={0.9} />
          </mesh>
        </group>
      )}
      <OrbitControls enabled={phase === "globe" && !draggingCrank} enableZoom={false} enablePan={false} minPolarAngle={Math.PI / 2.7} maxPolarAngle={Math.PI / 1.65} rotateSpeed={0.55} />
      <EffectComposer multisampling={0}>
        <Bloom intensity={0.6} luminanceThreshold={0.76} luminanceSmoothing={0.22} mipmapBlur />
        <Vignette eskil={false} offset={0.16} darkness={0.52} />
      </EffectComposer>
    </>
  );
}

function downloadCanvas(canvas, filename) {
  canvas.toBlob((blob) => {
    if (!blob) {
      console.error(`Could not create ${filename}.`);
      return;
    }
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = filename;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }, "image/png");
}

function renderPaperBack(card, palette) {
  const output = document.createElement("canvas");
  output.width = 1366;
  output.height = 900;
  const c = output.getContext("2d");
  c.fillStyle = palette.paper;
  c.fillRect(0, 0, output.width, output.height);
  for (let i = 0; i < 3600; i += 1) {
    c.globalAlpha = 0.12 + (i % 5) * 0.025;
    c.fillStyle = i % 2 ? "#d7c6a5" : "#ffffff";
    c.fillRect((i * 193) % output.width, (i * 79) % output.height, 3 + (i % 4), 1);
  }
  c.globalAlpha = 1;
  c.strokeStyle = "#b99b6d";
  c.lineWidth = 5;
  c.strokeRect(26, 26, output.width - 52, output.height - 52);
  c.fillStyle = palette.red;
  c.font = "bold 46px 'Special Elite', monospace";
  c.fillText("A Christmas greeting", 78, 115);
  c.strokeStyle = "#c5a877";
  c.lineWidth = 3;
  c.beginPath();
  c.moveTo(705, 160);
  c.lineTo(705, 810);
  c.stroke();
  c.fillStyle = palette.brown;
  c.font = "32px Georgia, 'Noto Sans Malayalam', serif";
  c.fillText(card.to || "Dear friends", 80, 207);
  c.font = "26px Georgia, 'Noto Sans Malayalam', serif";
  const words = (card.message || "").split(/\s+/);
  let line = "", y = 270;
  words.forEach((word) => {
    const test = line ? `${line} ${word}` : word;
    if (c.measureText(test).width > 535 && line) {
      c.fillText(line, 80, y);
      line = word;
      y += 42;
    } else line = test;
  });
  if (line) c.fillText(line, 80, y);
  c.font = "italic 30px Georgia, 'Noto Sans Malayalam', serif";
  c.fillText(card.from || "With love", 80, 790);
  [["✦", palette.red], ["✝", palette.green], ["❄", "#477288"]].forEach(([symbol, color], i) => {
    const x = 1038 + i * 80;
    c.fillStyle = "#fff8e4";
    c.fillRect(x, 70, 65, 80);
    c.setLineDash([6, 5]);
    c.strokeStyle = color;
    c.lineWidth = 3;
    c.strokeRect(x, 70, 65, 80);
    c.setLineDash([]);
    c.fillStyle = color;
    c.font = "34px Georgia";
    c.fillText(symbol, x + 17, 118);
    c.font = "11px Georgia";
    c.fillText("NOEL", x + 15, 139);
  });
  c.setLineDash([7, 9]);
  c.strokeStyle = "#b99b6d";
  c.lineWidth = 2;
  for (let i = 0; i < 6; i += 1) {
    c.beginPath();
    c.moveTo(760, 280 + i * 77);
    c.lineTo(1258, 280 + i * 77);
    c.stroke();
  }
  c.setLineDash([]);
  return output;
}

function PostcardEditor({ card, setCard, paletteName, setPaletteName, template, setTemplate, postcardBack, onFlip, onDownload, onCopy, copied, onBack, onGesture }) {
  const palette = PALETTES[paletteName];
  return (
    <div className="card-layout">
      <section className="editor-panel" aria-label="Postcard editor">
        <div className="editor-topline">
          <span className="eyebrow">THE KEEPSAKE</span>
          <button className="icon-button" onClick={onBack} aria-label="Return to the snow globe">↶ Globe</button>
        </div>
        <h2>Write home for Christmas</h2>
        <div className="template-row" aria-label="Card templates">
          {TEMPLATES.map((item) => (
            <button key={item.id} className={`template-chip ${template === item.id ? "active" : ""}`} onClick={() => { setTemplate(item.id); onGesture(); }} aria-pressed={template === item.id}>
              <span>{item.glyph}</span>{item.name}
            </button>
          ))}
        </div>
        <div className="palette-row" aria-label="Color themes">
          <span>Colour story</span>
          {Object.entries(PALETTES).map(([name, p]) => (
            <button key={name} title={`${name} palette`} aria-label={`${name} palette`} className={`swatch ${paletteName === name ? "selected" : ""}`} style={{ backgroundColor: p.red }} onClick={() => { setPaletteName(name); onGesture(); }} />
          ))}
        </div>
        <label className="form-field">To
          <input value={card.to} maxLength={70} onChange={(e) => setCard((old) => ({ ...old, to: e.target.value }))} placeholder="Dear friends" />
        </label>
        <label className="form-field">Your message <span>English or മലയാളം</span>
          <textarea value={card.message} maxLength={420} onChange={(e) => setCard((old) => ({ ...old, message: e.target.value }))} />
        </label>
        <label className="form-field">From
          <input value={card.from} maxLength={70} onChange={(e) => setCard((old) => ({ ...old, from: e.target.value }))} placeholder="With love, our family" />
        </label>
        <p className="font-note">Malayalam-friendly type · മലയാളം</p>
        <div className="edit-actions">
          <button className="primary-button" onClick={onFlip}>Flip postcard <span>↻</span></button>
          <button className="quiet-button" onClick={onDownload}>Download PNG</button>
          <button className="quiet-button" onClick={onCopy}>{copied ? "Link copied ✓" : "Copy share link"}</button>
        </div>
      </section>
      <section className="live-card-wrap" aria-label="Live postcard preview">
        <div className="preview-label">LIVE POSTCARD <span>{template === "moon" ? "☾" : template === "holly" ? "❋" : "✦"}</span></div>
        <div className={`live-postcard ${postcardBack ? "flipped" : ""}`} style={{ "--card-paper": palette.paper, "--card-red": palette.red, "--card-green": palette.green, "--card-brown": palette.brown }}>
          <div className="postcard-face">
            <div className="postcard-front-art">
              <span className="preview-moon">☾</span>
              <span className="preview-house">⌂</span>
              <span className="preview-lights">✦ · ✧ · ✦</span>
              <span className="preview-lane">CHRISTMAS EVE IN OUR LANE</span>
            </div>
            <div className="postcard-front-copy"><strong>{card.to || "Dear friends"}</strong><span>{TEMPLATES.find((item) => item.id === template)?.subtitle}</span><em>{card.from || "With love"}</em></div>
          </div>
          <div className="postcard-back-face">
            <span className="back-recipient">{card.to || "Dear friends"}</span>
            <p>{card.message || "Your Christmas message will appear here."}</p>
            <em>{card.from || "With love"}</em>
            <div className="preview-stamps"><b>✦</b><b>✝</b><b>❄</b></div>
            <span className="postmark">OUR LANE<br />DEC 24</span>
          </div>
        </div>
        <div className="preview-controls">
          <button className="round-control" onClick={onFlip} aria-label="Flip postcard">↻</button>
          <span>Front / back preview</span>
        </div>
        <div className="postcard-downloads">
          <button className="download-link" onClick={() => onDownload("front")}>↓ Front PNG</button>
          <button className="download-link" onClick={() => onDownload("back")}>↓ Back PNG</button>
        </div>
      </section>
    </div>
  );
}

const INITIAL_CARD = {
  to: "Dear friends",
  message: "May the light of Christmas fill your home with joy, peace and togetherness. Merry Christmas!",
  from: "With love, our family",
};

function cardFromUrl() {
  try {
    const raw = new URLSearchParams(window.location.search).get("card");
    if (!raw) return INITIAL_CARD;
    const details = JSON.parse(raw);
    return {
      to: typeof details.to === "string" ? details.to.slice(0, 70) : INITIAL_CARD.to,
      message: typeof details.message === "string" ? details.message.slice(0, 420) : INITIAL_CARD.message,
      from: typeof details.from === "string" ? details.from.slice(0, 70) : INITIAL_CARD.from,
    };
  } catch {
    return INITIAL_CARD;
  }
}

function App() {
  const [phase, setPhase] = useState("loading");
  const [stars, setStars] = useState([false, false, false, false]);
  const [gateOpen, setGateOpen] = useState(false);
  const [winding, setWinding] = useState(false);
  const [crank, setCrank] = useState(0);
  const [hasWound, setHasWound] = useState(false);
  const [swishing, setSwishing] = useState(false);
  const [paletteName, setPaletteName] = useState("classic");
  const [template, setTemplate] = useState("lanterns");
  const [extras, setExtras] = useState([]);
  const [selectedExtra, setSelectedExtra] = useState(null);
  const [card, setCard] = useState(cardFromUrl);
  const [postcardBack, setPostcardBack] = useState(false);
  const [copied, setCopied] = useState(false);
  const [motionReduced, setMotionReduced] = useState(false);
  const [draggingCrank, setDraggingCrank] = useState(false);
  const [shareError, setShareError] = useState("");
  const sound = useBellSound();
  const rendererRef = useRef(null);
  const shakeRef = useRef({ x: 0, y: 0, time: 0 });
  const palette = PALETTES[paletteName];
  const allLit = stars.every(Boolean);

  useEffect(() => {
    const timer = window.setTimeout(() => setPhase("globe"), 950);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    const savedPalette = query.get("palette");
    const savedTemplate = query.get("template");
    if (savedPalette && PALETTES[savedPalette]) setPaletteName(savedPalette);
    if (savedTemplate && TEMPLATES.some((item) => item.id === savedTemplate)) setTemplate(savedTemplate);
  }, []);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    setMotionReduced(media.matches);
    const onChange = (event) => setMotionReduced(event.matches);
    media.addEventListener?.("change", onChange);
    return () => media.removeEventListener?.("change", onChange);
  }, []);

  useEffect(() => {
    const stopDrag = () => setDraggingCrank(false);
    window.addEventListener("pointerup", stopDrag);
    window.addEventListener("pointercancel", stopDrag);
    return () => {
      window.removeEventListener("pointerup", stopDrag);
      window.removeEventListener("pointercancel", stopDrag);
    };
  }, []);

  useEffect(() => {
    if (!swishing) return undefined;
    const timer = window.setTimeout(() => setSwishing(false), 1300);
    return () => window.clearTimeout(timer);
  }, [swishing]);

  useEffect(() => {
    const handleDeviceShake = (event) => {
      if (phase !== "globe") return;
      const acceleration = event.accelerationIncludingGravity;
      if (!acceleration) return;
      const force = Math.hypot(acceleration.x || 0, acceleration.y || 0, acceleration.z || 0);
      if (force > 22) setSwishing(true);
    };
    window.addEventListener("devicemotion", handleDeviceShake);
    return () => window.removeEventListener("devicemotion", handleDeviceShake);
  }, [phase]);

  const wind = useCallback((amount = 1) => {
    setCrank((old) => old + amount * 0.035);
    setHasWound(true);
    setWinding(true);
    window.setTimeout(() => setWinding(false), 900);
    setSwishing(true);
  }, []);
  const enterLane = () => {
    sound.play();
    setPhase("dive");
  };
  const finishDive = useCallback(() => setPhase((current) => current === "dive" ? "lane" : current), []);
  const lightStar = (index) => {
    if (!gateOpen) return;
    sound.play();
    setStars((current) => current.map((lit, i) => i === index ? !lit : lit));
  };
  const openGate = () => {
    sound.play();
    setGateOpen(true);
  };
  const changeExtraPosition = (id, position) => setExtras((current) => current.map((item) => item.id === id ? { ...item, position } : item));
  const addExtra = (type) => {
    sound.play();
    const id = `${type}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    setExtras((current) => [...current, { id, type, position: [-0.15 + current.length * 0.34, -1.86, 4.25] }]);
    setSelectedExtra(id);
  };
  const removeExtra = () => {
    if (!selectedExtra) return;
    setExtras((current) => current.filter((item) => item.id !== selectedExtra));
    setSelectedExtra(null);
  };
  const showPostcard = () => {
    sound.play();
    setPostcardBack(false);
    setPhase("card");
  };
  const copyShareLink = async () => {
    const url = new URL(window.location.href);
    url.searchParams.set("card", JSON.stringify(card));
    url.searchParams.set("palette", paletteName);
    url.searchParams.set("template", template);
    try {
      await navigator.clipboard.writeText(url.toString());
      setCopied(true);
      setShareError("");
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setShareError("Clipboard access is unavailable here. Copy this link from the address bar after opening the share link action.");
      window.history.replaceState({}, "", url);
    }
  };

  const downloadCard = async (side = postcardBack ? "back" : "front") => {
    if (side === "back") {
      await document.fonts?.ready;
      const paper = renderPaperBack(card, palette);
      downloadCanvas(paper, "christmas-eve-in-our-lane-back.png");
      return;
    }
    const liveCanvas = rendererRef.current?.domElement;
    if (!liveCanvas) return;
    const output = document.createElement("canvas");
    output.width = 1366;
    output.height = 900;
    const context = output.getContext("2d");
    context.fillStyle = palette.paper;
    context.fillRect(0, 0, output.width, output.height);
    const targetAspect = output.width / output.height;
    const sourceAspect = liveCanvas.width / liveCanvas.height;
    let sx = 0, sy = 0, sw = liveCanvas.width, sh = liveCanvas.height;
    if (sourceAspect > targetAspect) {
      sw = liveCanvas.height * targetAspect;
      sx = (liveCanvas.width - sw) / 2;
    } else {
      sh = liveCanvas.width / targetAspect;
      sy = (liveCanvas.height - sh) / 2;
    }
    context.drawImage(liveCanvas, sx, sy, sw, sh, 0, 0, output.width, output.height);
    context.strokeStyle = palette.brown;
    context.lineWidth = 18;
    context.strokeRect(10, 10, output.width - 20, output.height - 20);
    context.fillStyle = palette.red;
    context.font = "bold 34px 'Special Elite', monospace";
    context.textAlign = "center";
    context.fillText(TEMPLATES.find((item) => item.id === template)?.name ?? "Christmas Eve in Our Lane", output.width / 2, 77);
    context.font = "italic 27px Georgia, serif";
    context.fillText(card.to || "Dear friends", output.width / 2, 845);
    downloadCanvas(output, "christmas-eve-in-our-lane-front.png");
  };

  const resetToGlobe = () => {
    setPhase("globe");
    setHasWound(false);
    setCrank(0);
    setStars([false, false, false, false]);
    setGateOpen(false);
    setExtras([]);
    setSelectedExtra(null);
  };
  const detectShake = (event) => {
    if (phase !== "globe") return;
    const now = performance.now();
    const previous = shakeRef.current;
    const distance = Math.hypot(event.clientX - previous.x, event.clientY - previous.y);
    if (previous.time && now - previous.time < 240 && distance > 58) setSwishing(true);
    shakeRef.current = { x: event.clientX, y: event.clientY, time: now };
  };

  return (
    <main className="experience" onPointerMove={detectShake}>
      <Canvas
        className="three-canvas"
        shadows
        dpr={[1, 1.6]}
        camera={{ position: [0, 0, 16], fov: 36, near: 0.1, far: 100 }}
        gl={{ antialias: true, alpha: false, powerPreference: "high-performance", preserveDrawingBuffer: true }}
        onCreated={({ gl }) => { rendererRef.current = gl; }}
        onPointerDown={sound.play}
      >
        <Suspense fallback={null}>
          <Scene
            phase={phase}
            palette={palette}
            stars={stars}
            onLight={lightStar}
            allLit={allLit}
            gateOpen={gateOpen}
            onGateOpen={openGate}
            onGesture={sound.play}
            winding={winding}
            crank={crank}
            onWind={wind}
            onCrankDrag={setDraggingCrank}
            draggingCrank={draggingCrank}
            swishing={swishing}
            extras={extras}
            onMoveExtra={changeExtraPosition}
            onSelectExtra={setSelectedExtra}
            selectedExtra={selectedExtra}
            onDiveComplete={finishDive}
            reducedMotion={motionReduced}
          />
        </Suspense>
      </Canvas>
      <div className={`grain-overlay ${phase === "globe" || phase === "loading" ? "globe-grain" : ""}`} aria-hidden="true" />
      <header className="topbar">
        <div className="brand-lockup">
          <span className="brand-mark">✦</span>
          <div><p>CHRISTMAS, CLOSE TO HOME</p><h1>Christmas Eve <i>in Our Lane</i></h1></div>
        </div>
        <div className="top-actions">
          <span className="step-marker">{phase === "loading" ? "A little Christmas magic…" : phase === "globe" ? "01 — The snow globe" : phase === "dive" ? "Through the glass…" : phase === "lane" ? "02 — Our lane, aglow" : "03 — Your postcard"}</span>
          <button className="sound-button" onClick={() => { sound.setMuted((old) => !old); if (sound.muted) sound.play(); }} aria-label={sound.muted ? "Turn sound on" : "Mute sound"} title={sound.muted ? "Turn sound on" : "Mute sound"}>
            <span>{sound.muted ? "♪̸" : "♫"}</span><small>{sound.muted ? "SOUND OFF" : "SOUND ON"}</small>
          </button>
        </div>
      </header>

      {phase === "loading" && <div className="loading-screen"><div className="loading-star">✦</div><span>Gathering the Christmas lights</span><div className="loading-line" /></div>}

      {(phase === "globe" || phase === "dive") && (
        <section className="globe-copy" aria-label="Snow globe controls">
          <span className="eyebrow">{phase === "dive" ? "A LANE IS WAITING" : "A LITTLE WORLD OF OUR OWN"}</span>
          <h2>{phase === "dive" ? "Come on in." : "Wind up a little wonder."}</h2>
          <p>{phase === "dive" ? "Past the glass, into the Christmas Eve we know by heart." : "Turn the gold crank. Snow will dance, the old gears will wake, and our lane will be waiting inside."}</p>
          <div className="globe-actions">
            <button className="primary-button" onClick={() => { sound.play(); wind(16); }}>↻ Wind the crank</button>
            <button className="text-button" onClick={enterLane} disabled={!hasWound}>Step into the lane <span>→</span></button>
          </div>
          <span className="drag-note">{hasWound ? "DRAG THE GLOBE TO TURN IT · SHAKE TO SWIRL THE SNOW" : "WIND THE CRANK TO OPEN THE WAY · DRAG THE GLOBE TO TURN IT"}</span>
        </section>
      )}

      {phase === "lane" && (
        <>
          <div className="lane-title"><span className="eyebrow">CHRISTMAS EVE · KERALA</span><h2>Our lane is waiting.</h2><p>Open the gate, then light every paper star.</p></div>
          <div className="lane-controls">
            {!gateOpen ? <button className="primary-button" onClick={openGate}>Open the iron gate <span>↗</span></button> : <span className="gate-open-note">THE GATE IS OPEN — TAP THE STARS</span>}
            <div className="star-progress" aria-label={`${stars.filter(Boolean).length} of 4 stars lit`}>{stars.map((lit, i) => <span key={i} className={lit ? "lit" : ""}>✦</span>)}</div>
            {allLit && <button className="primary-button carol-button" onClick={showPostcard}>Make your postcard <span>→</span></button>}
          </div>
          {allLit && <div className="greeting-note" role="status"><span>✦</span> Merry Christmas from our lane to yours! <span>✦</span></div>}
          <aside className="decorate-dock">
            <span className="dock-label">MAKE IT YOURS</span>
            {EXTRA_TYPES.map((type) => <button key={type.id} title={`Add ${type.title}`} aria-label={`Add ${type.title}`} onClick={() => addExtra(type.id)}>{type.glyph}</button>)}
            <button className="remove-extra" onClick={removeExtra} disabled={!selectedExtra} title="Remove selected decoration">−</button>
          </aside>
          <div className="theme-dock">
            <span>PALETTE</span>
            {Object.entries(PALETTES).map(([name, item]) => <button key={name} title={`${name} theme`} aria-label={`${name} theme`} className={paletteName === name ? "current" : ""} style={{ background: item.red }} onClick={() => { setPaletteName(name); sound.play(); }} />)}
          </div>
        </>
      )}

      {phase === "card" && (
        <div className="card-screen">
          <PostcardEditor
            card={card}
            setCard={setCard}
            paletteName={paletteName}
            setPaletteName={setPaletteName}
            template={template}
            setTemplate={setTemplate}
            postcardBack={postcardBack}
            onFlip={() => { setPostcardBack((old) => !old); sound.play(); }}
            onDownload={downloadCard}
            onCopy={copyShareLink}
            copied={copied}
            onBack={resetToGlobe}
            onGesture={sound.play}
          />
          <div className={`flip-overlay ${postcardBack ? "back-visible" : ""}`} aria-hidden="true" />
        </div>
      )}
      {shareError && <div className="share-error" role="status">{shareError}<button onClick={() => setShareError("")}>×</button></div>}
      {phase !== "card" && phase !== "loading" && <footer className="footer-note"><span>✧</span> Made beneath the same moon <span>✧</span></footer>}
    </main>
  );
}

export default App;
