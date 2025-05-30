import { useEffect, useRef, useState } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import { Link } from 'react-scroll';
import { FiDownload } from 'react-icons/fi';
import resumeData from '../../utils/resumeData';

const HeroSection = styled.section`
  height: 100vh;
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
  position: relative;
  overflow: hidden;
  background-color: var(--background);
`;

const CanvasContainer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 1;
`;

const ContentContainer = styled.div`
  position: relative;
  z-index: 2;
  max-width: 1200px;
  width: 100%;
  padding: 0 2rem;
  text-align: center;
`;

const Title = styled(motion.h1)`
  font-size: 4.5rem;
  font-weight: 800;
  margin-bottom: 1rem;
  background: linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  text-fill-color: transparent;
  
  @media (max-width: 768px) {
    font-size: 3rem;
  }
`;

const Subtitle = styled(motion.div)`
  font-size: 2rem;
  color: var(--text);
  margin-bottom: 2rem;
  font-weight: 400;
  height: 3rem;
  display: flex;
  justify-content: center;
  align-items: center;
  
  @media (max-width: 768px) {
    font-size: 1.5rem;
    height: 2.5rem;
  }
`;

const TypedText = styled.span`
  color: var(--primary);
  border-right: 0.15em solid var(--primary);
  animation: blink-caret 0.75s step-end infinite;
  white-space: nowrap;
  overflow: hidden;

  @keyframes blink-caret {
    from, to { border-color: transparent; }
    50% { border-color: var(--primary); }
  }
`;

const ButtonGroup = styled(motion.div)`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  align-items: center;
  
  @media (max-width: 768px) {
    gap: 1rem;
  }
`;

const ActionButtons = styled.div`
  display: flex;
  gap: 1.5rem;
  
  @media (max-width: 768px) {
    flex-direction: column;
    gap: 1rem;
    width: 100%;
  }
`;

const ScrollLink = styled(motion(Link))`
  padding: 0.75rem 2rem;
  border-radius: 50px;
  border: none;
  font-size: 1rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-block;
  text-decoration: none;
  
  &.primary {
    background: linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%);
    color: white;
    box-shadow: 0 10px 20px rgba(86, 156, 214, 0.3);
    
    &:hover {
      transform: translateY(-3px);
      box-shadow: 0 15px 25px rgba(86, 156, 214, 0.4);
    }
  }
  
  &.secondary {
    background: transparent;
    color: var(--primary);
    border: 2px solid var(--primary);
    
    &:hover {
      background-color: rgba(86, 156, 214, 0.1);
      transform: translateY(-3px);
    }
  }
`;

const DownloadButton = styled(motion.a)`
  padding: 0.75rem 2rem;
  border-radius: 50px;
  border: none;
  font-size: 0.95rem;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  text-decoration: none;
  background: transparent;
  color: var(--foreground);
  opacity: 0.8;
  
  &:hover {
    transform: translateY(-3px);
    opacity: 1;
    color: var(--primary);
  }
  
  svg {
    font-size: 1.2rem;
    color: var(--primary);
  }
  
  @media (max-width: 768px) {
    margin-top: 0.5rem;
  }
`;

const Hero = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { name } = resumeData;
  const [typedSkill, setTypedSkill] = useState('');
  const [currentSkillIndex, setCurrentSkillIndex] = useState(0);
  const [isDeleting, setIsDeleting] = useState(false);
  const [typingSpeed, setTypingSpeed] = useState(100);
  
  // List of skills to display
  const skills = [
    'Software Engineer',
    'Backend Developer',
    '.Net(C#) Expert',
    'Scalable Systems Designer'
  ];
  
  useEffect(() => {
    const handleTyping = () => {
      const currentSkill = skills[currentSkillIndex];
      const shouldDelete = isDeleting;
      
      // If deleting, reduce the skill by one character
      // If typing, add one character
      setTypedSkill(prev => 
        shouldDelete 
          ? currentSkill.substring(0, prev.length - 1)
          : currentSkill.substring(0, prev.length + 1)
      );
      
      // Set typing speed
      // Faster when deleting, slower when typing
      setTypingSpeed(isDeleting ? 70 : 100);
      
      // If finished typing the current skill
      if (!isDeleting && typedSkill === currentSkill) {
        // Pause before starting to delete
        setTimeout(() => setIsDeleting(true), 1200);
      } 
      // If finished deleting
      else if (isDeleting && typedSkill === '') {
        setIsDeleting(false);
        // Move to the next skill (loop back to beginning if at end)
        setCurrentSkillIndex((prev) => (prev + 1) % skills.length);
      }
    };
    
    const timer = setTimeout(handleTyping, typingSpeed);
    return () => clearTimeout(timer);
  }, [typedSkill, isDeleting, currentSkillIndex, skills, typingSpeed]);
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    
    // Set canvas dimensions
    const resizeCanvas = () => {
      if (!canvas) return;
      canvas.width = window.innerWidth;
      canvas.height = window.innerHeight;
    };
    
    window.addEventListener('resize', resizeCanvas);
    resizeCanvas();
    
    // Determine number of particles based on screen width - only calculated once on load
    const getParticleCount = () => {
      const width = window.innerWidth;
      if (width >= 992) return 100;  // Desktop and Laptop
      if (width >= 768) return 75;   // Tablet
      return 35;                     // Mobile
    };
    
    // Particle properties
    const particlesArray: Particle[] = [];
    let numberOfParticles = getParticleCount();
    const primaryColor = getComputedStyle(document.documentElement).getPropertyValue('--primary').trim();
    const secondaryColor = getComputedStyle(document.documentElement).getPropertyValue('--secondary').trim();
    
    // Mouse position for interactive effect
    let mouse = {
      x: null as number | null,
      y: null as number | null,
      radius: 150
    };
    
    window.addEventListener('mousemove', function(event) {
      mouse.x = event.x;
      mouse.y = event.y;
    });
    
    // Particle class
    class Particle {
      x: number = 0;
      y: number = 0;
      directionX: number = 0;
      directionY: number = 0;
      size: number = 0;
      color: string = primaryColor;
      speedBase: number = 0;
      
      constructor() {
        if (!canvas) return;
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.directionX = Math.random() * 1 - 0.5;
        this.directionY = Math.random() * 1 - 0.5;
        this.size = Math.random() * 5 + 1;
        this.speedBase = Math.random() * 0.5 + 0.2;
        
        // Gradient colors from primary to secondary
        const colorIndex = Math.random();
        this.color = colorIndex > 0.5 ? primaryColor : secondaryColor;
      }
      
      draw() {
        if (!ctx) return;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fillStyle = this.color;
        ctx.fill();
      }
      
      update() {
        if (!canvas) return;
        
        // Boundary check
        if (this.x + this.size > canvas.width || this.x - this.size < 0) {
          this.directionX = -this.directionX;
        }
        if (this.y + this.size > canvas.height || this.y - this.size < 0) {
          this.directionY = -this.directionY;
        }
        
        // Mouse interaction
        if (mouse.x !== null && mouse.y !== null) {
          const dx = mouse.x - this.x;
          const dy = mouse.y - this.y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < mouse.radius) {
            if (mouse.x < this.x && this.x < canvas.width - this.size * 10) {
              this.x += 3;
            }
            if (mouse.x > this.x && this.x > this.size * 10) {
              this.x -= 3;
            }
            if (mouse.y < this.y && this.y < canvas.height - this.size * 10) {
              this.y += 3;
            }
            if (mouse.y > this.y && this.y > this.size * 10) {
              this.y -= 3;
            }
          }
        }
        
        // Move particles
        this.x += this.directionX;
        this.y += this.directionY;
        
        // Draw particles
        this.draw();
      }
    }
    
    // Create particles
    function init() {
      particlesArray.length = 0;
      for (let i = 0; i < numberOfParticles; i++) {
        particlesArray.push(new Particle());
      }
    }
    
    // Connect particles with lines
    function connect() {
      const opacity = 0.7;
      for (let a = 0; a < particlesArray.length; a++) {
        for (let b = a; b < particlesArray.length; b++) {
          const dx = particlesArray[a].x - particlesArray[b].x;
          const dy = particlesArray[a].y - particlesArray[b].y;
          const distance = Math.sqrt(dx * dx + dy * dy);
          
          if (distance < 120) {
            if (ctx) {
              ctx.strokeStyle = `rgba(86, 156, 214, ${opacity - (distance / 120)})`;
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(particlesArray[a].x, particlesArray[a].y);
              ctx.lineTo(particlesArray[b].x, particlesArray[b].y);
              ctx.stroke();
            }
          }
        }
      }
    }
    
    // Animation loop
    function animate() {
      requestAnimationFrame(animate);
      if (!ctx || !canvas) return;
      
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      
      for (let i = 0; i < particlesArray.length; i++) {
        particlesArray[i].update();
      }
      connect();
    }
    
    init();
    animate();
    
    // Cleanup
    return () => {
      window.removeEventListener('resize', resizeCanvas);
      window.removeEventListener('mousemove', function(event) {
        mouse.x = event.x;
        mouse.y = event.y;
      });
    };
  }, []);
  
  return (
    <HeroSection id="hero">
      <CanvasContainer>
        <canvas ref={canvasRef}></canvas>
      </CanvasContainer>
      <ContentContainer>
        <Title
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
        >
          {name}
        </Title>
        <Subtitle
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.4 }}
        >
          <TypedText>{typedSkill}</TypedText>
        </Subtitle>
        <ButtonGroup
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
        >
          <ActionButtons>
            <ScrollLink
              to="experience"
              spy={true}
              smooth={true}
              offset={-60}
              duration={200}
              delay={0}
              className="primary"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              View My Work
            </ScrollLink>
            <ScrollLink
              to="about"
              spy={true}
              smooth={true}
              offset={-60}
              duration={200}
              delay={0}
              className="secondary"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
            >
              Contact Me
            </ScrollLink>
          </ActionButtons>
          
          <DownloadButton
            href="/assets/Resume.pdf"
            target="_blank"
            rel="noopener noreferrer"
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
            download
          >
            <FiDownload /> Download CV
          </DownloadButton>
        </ButtonGroup>
      </ContentContainer>
    </HeroSection>
  );
};

export default Hero; 