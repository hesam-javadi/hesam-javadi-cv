import { useState, useEffect } from 'react';
import styled from 'styled-components';
import { Link } from 'react-scroll';
import { motion, AnimatePresence } from 'framer-motion';
import { FiCode, FiMenu, FiX } from 'react-icons/fi';

const navItems = [
  { id: 'hero', title: 'Home' },
  { id: 'about', title: 'About' },
  { id: 'experience', title: 'Experience' },
  { id: 'education', title: 'Education' },
  { id: 'skills', title: 'Skills' }
];

const NavbarContainer = styled.nav<{ isScrolled: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: var(--header-height);
  z-index: 100;
  padding: 0 1.5rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  background-color: ${({ isScrolled }) => isScrolled ? 'rgba(30, 30, 30, 0.95)' : 'transparent'};
  backdrop-filter: ${({ isScrolled }) => isScrolled ? 'blur(5px)' : 'none'};
  box-shadow: ${({ isScrolled }) => isScrolled ? '0 2px 10px rgba(0, 0, 0, 0.1)' : 'none'};
  transition: all 0.3s ease;
`;

const Logo = styled.div`
  display: flex;
  align-items: center;
  font-weight: bold;
  font-size: 1.5rem;
  cursor: pointer;

  a {
    display: flex;
    align-items: center;
    color: var(--primary);
    text-decoration: none;
  }

  svg {
    margin-right: 0.5rem;
  }
`;

const NavItems = styled.div`
  display: flex;
  gap: 2rem;

  @media (max-width: 768px) {
    display: none;
  }
`;

const NavItem = styled.div`
  cursor: pointer;
  color: var(--foreground);
  transition: color 0.3s ease;
  position: relative;

  a {
    text-decoration: none;
    color: inherit;
  }

  &:after {
    content: '';
    position: absolute;
    width: 0;
    height: 2px;
    bottom: -4px;
    left: 0;
    background-color: var(--primary);
    transition: width 0.3s ease;
  }

  &:hover {
    color: var(--primary);

    &:after {
      width: 100%;
    }
  }

  &.active {
    color: var(--primary);

    &:after {
      width: 100%;
    }
  }
`;

const MobileMenuButton = styled.button`
  background: transparent;
  border: none;
  color: var(--foreground);
  font-size: 1.5rem;
  cursor: pointer;
  display: none;
  padding: 0.5rem;

  @media (max-width: 768px) {
    display: block;
  }
`;

const MobileMenu = styled(motion.div)`
  position: fixed;
  top: var(--header-height);
  left: 0;
  width: 100%;
  height: calc(100vh - var(--header-height));
  background-color: var(--background);
  display: flex;
  flex-direction: column;
  padding: 2rem;
  z-index: 90;
`;

const MobileNavItem = styled(motion.div)`
  padding: 1rem 0;
  font-size: 1.25rem;
  border-bottom: 1px solid rgba(255, 255, 255, 0.1);
  cursor: pointer;
  color: var(--foreground);
  transition: color 0.3s ease;

  &:hover, &.active {
    color: var(--primary);
  }
`;

const Navbar = () => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [activeSection, setActiveSection] = useState('hero');

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 50);
      
      // Determine active section based on scroll position
      const sections = navItems.map(item => document.getElementById(item.id));
      const scrollPosition = window.scrollY + 100; // Offset to trigger a bit earlier
      
      sections.forEach((section) => {
        if (!section) return;
        
        const sectionTop = section.offsetTop;
        const sectionHeight = section.offsetHeight;
        
        if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
          setActiveSection(section.id);
        }
      });
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  return (
    <NavbarContainer isScrolled={isScrolled}>
      <Logo>
        <Link
          to="hero"
          spy={false}
          smooth={true}
          offset={0}
          duration={200}
          delay={0}
        >
          <FiCode /> Hesam Javadi
        </Link>
      </Logo>
      
      <NavItems>
        {navItems.map((item) => (
          <NavItem 
            key={item.id}
            className={activeSection === item.id ? 'active' : ''}
          >
            <Link 
              to={item.id} 
              spy={true} 
              smooth={true} 
              offset={-60} 
              duration={300}
              delay={0}
              activeClass="active"
              onClick={() => setActiveSection(item.id)}
            >
              {item.title}
            </Link>
          </NavItem>
        ))}
      </NavItems>

      <MobileMenuButton onClick={toggleMobileMenu}>
        {isMobileMenuOpen ? <FiX /> : <FiMenu />}
      </MobileMenuButton>

      <AnimatePresence>
        {isMobileMenuOpen && (
          <MobileMenu
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: -20, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            {navItems.map((item, index) => (
              <MobileNavItem
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className={activeSection === item.id ? 'active' : ''}
              >
                <Link 
                  to={item.id} 
                  spy={true} 
                  smooth={true} 
                  offset={-60} 
                  duration={300}
                  delay={0}
                  activeClass="active"
                  onClick={() => {
                    setActiveSection(item.id);
                    closeMobileMenu();
                  }}
                >
                  {item.title}
                </Link>
              </MobileNavItem>
            ))}
          </MobileMenu>
        )}
      </AnimatePresence>
    </NavbarContainer>
  );
};

export default Navbar; 