import { useRef, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, Stars, MeshDistortMaterial, Text } from '@react-three/drei';
import * as THREE from 'three';

// Scroll-reactive camera drift and deep space exploration
const ScrollCamera = () => {
  const { camera, scene } = useThree();
  const smooth = useRef(0);

  useFrame(({ clock }) => {
    const total = document.body.scrollHeight - window.innerHeight;
    const scroll = total > 0 ? window.scrollY / total : 0;
    smooth.current += (scroll - smooth.current) * 0.04;
    
    const t = clock.getElapsedTime() * 0.1;

    // Fly deep into the Z-axis as we scroll down
    const depth = 6.5 - smooth.current * 25; 

    camera.position.z = depth;
    // Add a bit of natural drifting motion
    camera.position.y = -smooth.current * 3.0 + Math.sin(t * 2) * 1.5;
    camera.position.x = Math.cos(t) * 2.0;
    
    // Look ahead into the depth of space, with a slight tilt
    camera.lookAt(camera.position.x * 0.5, camera.position.y * 0.5, depth - 10);

    // Dynamic fog: Keep far-plane pushed out so background symbols remain visible
    if (scene.fog) {
      scene.fog.near = 2 - smooth.current * 1.5; 
      scene.fog.far = 45 - smooth.current * 15;  // Extended far plane so fog doesn't swallow symbols
    }
  });

  return null;
};


// Programming symbols for floating elements
const PROGRAMMING_SYMBOLS = ['< />', '{ }', '()', '=>', 'def', '::', '[]', '===', '~$', '&&', '||', '!=', '/>', ';;', '=>'];

// Floating programming symbols scattered in space
const FloatingSymbol = ({ position, scale, color, speed, offset, symbol }) => {
  const ref = useRef(null);
  const { camera } = useThree();
  const [px, py, pz] = position;
  
  // Random wandering parameters for unique paths
  const wanderRadiusX = useMemo(() => Math.random() * 8 + 4, []);
  const wanderRadiusZ = useMemo(() => Math.random() * 8 + 4, []);
  const bobAmplitude = useMemo(() => Math.random() * 2 + 1, []);

  useFrame(({ clock }) => {
    if (ref.current) {
      const t = clock.getElapsedTime() * speed + offset;
      
      // Base wandering movement
      let finalX = px + Math.sin(t * 0.4) * wanderRadiusX;
      let finalY = py + Math.sin(t * 0.6) * bobAmplitude;
      
      // Removed the constant forward velocity. Now, their forward/backward movement 
      // is completely driven by the camera's physical scrolling through space!
      // This means scrolling down = they fly towards you. Scrolling up = they fly backward.
      let finalZ = pz + Math.cos(t * 0.3) * wanderRadiusZ;
      
      // Robust Infinite Modulo Wrapping Logic
      const wrap = (val, min, max) => {
        const range = max - min;
        return ((((val - min) % range) + range) % range) + min;
      };

      const camZ = camera.position.z;
      const camY = camera.position.y;
      const camX = camera.position.x;

      // Wrap Z so they always spawn deep in space (camZ - 40) and fly towards the camera (camZ + 5)
      finalZ = wrap(finalZ, camZ - 40, camZ + 5);
      
      // Wrap Y so they are always visible vertically no matter how far down we scroll
      finalY = wrap(finalY, camY - 25, camY + 25);
      
      // Wrap X to ensure they fill the width of the screen
      finalX = wrap(finalX, camX - 30, camX + 30);
      
      ref.current.position.set(finalX, finalY, finalZ);
      
      // Gentle tumbling rotation
      ref.current.rotation.x += 0.005;
      ref.current.rotation.y += 0.008;
      ref.current.rotation.z += 0.003;
    }
  });

  return (
    <Text
      ref={ref}
      position={position}
      scale={scale * 8} // Scaled down to a balanced size
      color={color}
      fontSize={0.8}
      maxWidth={4}
      lineHeight={1}
      letterSpacing={0.05}
      textAlign="center"
      anchorX="center"
      anchorY="middle"
      fillOpacity={0.9} // Greatly increased opacity for high visibility
      outlineWidth={0.015}
      outlineColor={color}
    >
      {symbol}
    </Text>
  );
};

const FloatingSymbols = () => {
  const symbols = useMemo(() =>
    Array.from({ length: 120 }, (_, i) => ({
      // Scatter completely randomly across a massive 3D volume
      position: [
        (Math.random() - 0.5) * 35, 
        (Math.random() - 0.5) * 40, 
        (Math.random() - 0.5) * 40 - 10,
      ],
      scale: Math.random() * 0.14 + 0.04,
      // Array of extremely bright neon colors for maximum visibility against the dark space
      color: ['#00FFCC', '#FF3366', '#E5C07B', '#C678DD', '#56B6C2', '#98C379', '#FF9900', '#F97316'][i % 8],
      speed: Math.random() * 0.2 + 0.05,
      offset: Math.random() * Math.PI * 2,
      symbol: PROGRAMMING_SYMBOLS[i % PROGRAMMING_SYMBOLS.length]
    })),
  []);

  return <>{symbols.map((s, i) => <FloatingSymbol key={i} {...s} />)}</>;
};

// Ambient glow orbs
const GlowOrb = ({ position, color, scale }) => {
  const ref = useRef(null);
  useFrame(({ clock }) => {
    if (ref.current) {
      ref.current.material.opacity = 0.05 + Math.sin(clock.getElapsedTime() * 0.4) * 0.02;
    }
  });
  return (
    <mesh ref={ref} position={position} scale={scale}>
      <sphereGeometry args={[1, 16, 16]} />
      <meshBasicMaterial color={color} transparent opacity={0.05} side={THREE.BackSide} />
    </mesh>
  );
};

// The full scene
const BackgroundScene = () => (
  <>
    <ambientLight intensity={0.3} />
    <pointLight position={[5, 4, 5]}    color="#14B8A6" intensity={3.5} distance={25} />
    <pointLight position={[-5, -3, -5]} color="#8B5CF6" intensity={3}   distance={22} />
    <pointLight position={[0, 4, 6]}    color="#4338CA" intensity={1.5} distance={16} />

    {/* Fog for deep space fade-out effect */}
    <fog attach="fog" args={['#050816', 5, 25]} />

    {/* Deep starfield */}
    <Stars radius={100} depth={50} count={8000} factor={4} saturation={0.5} fade speed={2} />

    <FloatingSymbols />
    <ScrollCamera />
  </>
);

// ─── Exported component ───────────────────────────────────────────────────────
const GlobalThreeBackground = () => (
  <div
    className="fixed inset-0 pointer-events-none"
    style={{ zIndex: 0 }}
    aria-hidden="true"
  >
    <Canvas
      camera={{ position: [0, 0, 6.5], fov: 58 }}
      dpr={[1, Math.min(typeof window !== 'undefined' ? window.devicePixelRatio : 1, 1.5)]}
      gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
      style={{ background: 'transparent', width: '100%', height: '100%' }}
    >
      <BackgroundScene />
    </Canvas>


  </div>
);

export default GlobalThreeBackground;
