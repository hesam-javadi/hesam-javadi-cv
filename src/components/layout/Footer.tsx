import styled from 'styled-components';
import { FiCode, FiGithub, FiLinkedin, FiMail, FiHeart, FiArrowUp } from 'react-icons/fi';
import { motion } from 'framer-motion';
import { Link } from 'react-scroll';

const FooterContainer = styled.footer`
  position: relative;
  background: linear-gradient(180deg, var(--background) 0%, #141414 100%);
  padding: 5rem 1.5rem 3rem;
  overflow: hidden;
  
  &:before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 1px;
    background: linear-gradient(90deg, rgba(86, 156, 214, 0) 0%, rgba(86, 156, 214, 0.5) 50%, rgba(86, 156, 214, 0) 100%);
  }
`;

const BackgroundElements = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  z-index: 0;
  overflow: hidden;
  opacity: 0.05;
  
  &:before, &:after {
    content: "";
    position: absolute;
    background: var(--primary);
    border-radius: 50%;
  }
  
  &:before {
    width: 300px;
    height: 300px;
    top: -150px;
    right: -150px;
    opacity: 0.5;
  }
  
  &:after {
    width: 250px;
    height: 250px;
    bottom: -100px;
    left: -100px;
    opacity: 0.3;
  }
`;

const FooterContent = styled.div`
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(250px, 1fr));
  gap: 3rem;
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
    text-align: center;
  }
`;

const FooterSection = styled.div`
  display: flex;
  flex-direction: column;
`;

const FooterLogo = styled.div`
  display: flex;
  align-items: center;
  margin-bottom: 1.5rem;
  font-weight: bold;
  font-size: 2rem;
  background: linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  
  @media (max-width: 768px) {
    justify-content: center;
  }

  svg {
    margin-right: 0.75rem;
    font-size: 1.75rem;
  }
`;

const FooterTagline = styled.p`
  color: var(--foreground);
  font-size: 1rem;
  line-height: 1.6;
  margin-bottom: 2rem;
  opacity: 0.8;
  max-width: 300px;
  
  @media (max-width: 768px) {
    margin: 0 auto 2rem;
  }
`;

const SectionTitle = styled.h3`
  color: var(--primary);
  font-size: 1.25rem;
  margin-bottom: 1.5rem;
  position: relative;
  padding-bottom: 0.75rem;
  
  &:after {
    content: '';
    position: absolute;
    bottom: 0;
    left: 0;
    width: 40px;
    height: 2px;
    background: linear-gradient(90deg, var(--primary), var(--secondary));
    
    @media (max-width: 768px) {
      left: 50%;
      transform: translateX(-50%);
    }
  }
`;

const FooterNav = styled.nav`
  display: flex;
  flex-direction: column;
  gap: 0.75rem;
`;

const FooterLink = styled.a`
  color: var(--foreground);
  text-decoration: none;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  font-size: 0.95rem;
  opacity: 0.8;
  
  &:before {
    content: ">";
    color: var(--primary);
    margin-right: 0.5rem;
    font-family: monospace;
    opacity: 0;
    transform: translateX(-5px);
    transition: all 0.3s ease;
  }
  
  &:hover {
    color: var(--primary);
    opacity: 1;
    transform: translateX(3px);
    
    &:before {
      opacity: 1;
      transform: translateX(0);
    }
  }
`;

const NavLink = styled(Link)`
  color: var(--foreground);
  text-decoration: none;
  transition: all 0.3s ease;
  display: inline-flex;
  align-items: center;
  font-size: 0.95rem;
  opacity: 0.8;
  cursor: pointer;
  
  &:before {
    content: ">";
    color: var(--primary);
    margin-right: 0.5rem;
    font-family: monospace;
    opacity: 0;
    transform: translateX(-5px);
    transition: all 0.3s ease;
  }
  
  &:hover {
    color: var(--primary);
    opacity: 1;
    transform: translateX(3px);
    
    &:before {
      opacity: 1;
      transform: translateX(0);
    }
  }
`;

const SocialLinks = styled.div`
  display: flex;
  gap: 1rem;
  margin-top: 1.5rem;
  
  @media (max-width: 768px) {
    justify-content: center;
  }
`;

const SocialLink = styled(motion.a)`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(145deg, #1e1e1e, #191919);
  color: var(--foreground);
  font-size: 1.1rem;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
  transition: all 0.3s ease;
  
  &:hover {
    color: white;
    background: linear-gradient(90deg, var(--primary) 0%, var(--secondary) 100%);
    transform: translateY(-3px);
    box-shadow: 0 8px 20px rgba(86, 156, 214, 0.3);
  }
`;

const BottomBar = styled.div`
  position: relative;
  z-index: 1;
  max-width: 1200px;
  margin: 4rem auto 0;
  padding-top: 2rem;
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid rgba(255, 255, 255, 0.05);
  
  @media (max-width: 768px) {
    flex-direction: column;
    gap: 1.5rem;
  }
`;

const Copyright = styled.div`
  color: var(--foreground);
  font-size: 0.9rem;
  opacity: 0.7;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  justify-content: center;
  
  svg {
    color: #e25555;
    margin: 0 0.3rem;
    flex-shrink: 0;
  }
  
  @media (max-width: 768px) {
    text-align: center;
    justify-content: center;
    width: 100%;
    line-height: 1.6;
  }
`;

const BackToTop = styled(motion.div)`
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--primary);
  font-size: 0.9rem;
  transition: all 0.3s ease;
  
  svg {
    padding: 0.4rem;
    background: rgba(86, 156, 214, 0.1);
    border-radius: 50%;
    transition: all 0.3s ease;
  }
  
  &:hover {
    color: var(--secondary);
    
    svg {
      background: rgba(86, 156, 214, 0.2);
      transform: translateY(-3px);
    }
  }
`;

const Footer = () => {
  const currentYear = new Date().getFullYear();
  
  return (
    <FooterContainer>
      <BackgroundElements />
      <FooterContent>
        <FooterSection>
          <FooterLogo>
            <FiCode /> Hesam Javadi
          </FooterLogo>
          <FooterTagline>
            Passionate software developer specializing in backend development with expertise in C# and ASP.NET Core.
          </FooterTagline>
        </FooterSection>
        
        <FooterSection>
          <SectionTitle>Quick Links</SectionTitle>
          <FooterNav>
            <NavLink 
              to="hero"
              spy={false}
              smooth={true}
              offset={0}
              duration={800}
            >
              Home
            </NavLink>
            <NavLink 
              to="about"
              spy={false}
              smooth={true}
              offset={-60}
              duration={800}
            >
              About Me
            </NavLink>
            <NavLink 
              to="experience"
              spy={false}
              smooth={true}
              offset={-60}
              duration={800}
            >
              Experience
            </NavLink>
            <NavLink 
              to="education"
              spy={false}
              smooth={true}
              offset={-60}
              duration={800}
            >
              Education
            </NavLink>
            <NavLink 
              to="skills"
              spy={false}
              smooth={true}
              offset={-60}
              duration={800}
            >
              Skills
            </NavLink>
          </FooterNav>
        </FooterSection>
        
        <FooterSection>
          <SectionTitle>Contact</SectionTitle>
          <FooterNav>
            <FooterLink href="mailto:hesamjavadi.023@gmail.com">hesamjavadi.023@gmail.com</FooterLink>
            <FooterLink href="tel:+989907406599">+98 990 740 6599</FooterLink>
            <FooterLink href="#about">Tehran, Iran</FooterLink>
          </FooterNav>
          <SocialLinks>
            <SocialLink 
              href="https://github.com/hesam-javadi" 
              target="_blank" 
              rel="noopener noreferrer"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              aria-label="GitHub"
            >
              <FiGithub />
            </SocialLink>
            <SocialLink 
              href="https://www.linkedin.com/in/hesam-javadi" 
              target="_blank" 
              rel="noopener noreferrer"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              aria-label="LinkedIn"
            >
              <FiLinkedin />
            </SocialLink>
            <SocialLink 
              href="mailto:hesamjavadi.023@gmail.com" 
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.95 }}
              aria-label="Email"
            >
              <FiMail />
            </SocialLink>
          </SocialLinks>
        </FooterSection>
      </FooterContent>
      
      <BottomBar>
        <Copyright>
          © {currentYear} Made with <FiHeart /> by Hesam
        </Copyright>
        
        <Link
          to="hero"
          spy={false}
          smooth={true}
          offset={0}
          duration={800}
          style={{ textDecoration: 'none' }}
        >
          <BackToTop
            whileHover={{ scale: 1.05 }}
            whileTap={{ scale: 0.95 }}
          >
            <span>Back to top</span>
            <FiArrowUp />
          </BackToTop>
        </Link>
      </BottomBar>
    </FooterContainer>
  );
};

export default Footer; 