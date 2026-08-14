import styled from 'styled-components';
import { motion } from 'framer-motion';
import { FiMail, FiMapPin, FiPhone, FiCalendar, FiGithub, FiLinkedin, FiUser, FiDownload } from 'react-icons/fi';
import resumeData from '../../utils/resumeData';

const AboutSection = styled.section`
  padding: 6rem 1.5rem;
  background-color: var(--background);
  position: relative;
  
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

const AboutContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 4rem;
  
  @media (max-width: 992px) {
    grid-template-columns: 1fr;
    gap: 3rem;
  }
`;

const ProfileSection = styled(motion.div)`
  display: flex;
  flex-direction: column;
  
  @media (max-width: 992px) {
    order: 2;
  }
`;

const ContactSection = styled(motion.div)`
  position: relative;
  
  @media (max-width: 992px) {
    order: 1;
  }
`;

const SectionTitle = styled.h2`
  color: var(--primary);
  font-size: 2rem;
  margin-bottom: 2.5rem;
  position: relative;
  display: inline-block;
  
  &:after {
    content: '';
    position: absolute;
    bottom: -10px;
    left: 0;
    width: 50px;
    height: 3px;
    background-color: var(--primary);
  }
`;

const BioText = styled.div`
  font-size: 1.1rem;
  line-height: 1.8;
  color: var(--foreground);
  margin-bottom: 2rem;
  
  p {
    margin-bottom: 1.5rem;
  }
  
  .highlight {
    color: var(--primary);
    font-weight: 500;
  }
`;

const QuoteCard = styled(motion.div)`
  background: linear-gradient(145deg, #232323, #1a1a1a);
  padding: 2rem;
  border-radius: 8px;
  margin-top: 2rem;
  position: relative;
  box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.3);
  border-left: 4px solid var(--primary);
  
  &:before {
    content: '"';
    position: absolute;
    top: 5px;
    left: 15px;
    font-size: 4rem;
    color: rgba(86, 156, 214, 0.2);
    font-family: Georgia, serif;
  }
`;

const Quote = styled.p`
  font-style: italic;
  line-height: 1.6;
  margin-bottom: 1rem;
  padding-left: 1rem;
`;

const QuoteAuthor = styled.p`
  text-align: right;
  color: var(--primary);
  font-weight: 500;
`;

const ContactCard = styled(motion.div)`
  background: linear-gradient(145deg, #232323, #1a1a1a);
  border-radius: 12px;
  padding: 2.5rem;
  box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.3);
  position: relative;
  overflow: hidden;
  
  &:before {
    content: "";
    position: absolute;
    top: 0;
    right: 0;
    width: 150px;
    height: 150px;
    background: radial-gradient(circle, rgba(86, 156, 214, 0.15) 0%, rgba(0, 0, 0, 0) 70%);
    border-radius: 50%;
  }
`;

const ContactInfo = styled.div`
  margin-top: 1.5rem;
`;

const ContactItem = styled(motion.div)`
  display: flex;
  align-items: center;
  margin-bottom: 1.5rem;
  
  svg {
    color: var(--primary);
    margin-right: 1rem;
    font-size: 1.25rem;
    flex-shrink: 0;
  }
  
  a {
    color: var(--foreground);
    text-decoration: none;
    transition: color 0.3s ease;
    
    &:hover {
      color: var(--primary);
    }
  }
`;

const SocialLinks = styled.div`
  display: flex;
  gap: 1.5rem;
  margin-top: 2rem;
`;

const SocialLink = styled(motion.a)`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  border-radius: 50%;
  background-color: #2a2a2a;
  color: var(--foreground);
  font-size: 1.4rem;
  transition: all 0.3s ease;
  
  &:hover {
    background-color: var(--primary);
    color: #fff;
    transform: translateY(-3px);
  }
`;

const CodeLines = styled.div`
  position: absolute;
  left: 0.5rem;
  top: 3rem;
  bottom: 3rem;
  display: flex;
  flex-direction: column;
  color: #444;
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 0.8rem;
  
  span {
    line-height: 1.8;
  }
`;

const profileVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.6,
      when: "beforeChildren",
      staggerChildren: 0.2
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.5
    }
  }
};

const About = () => {
  const { name, email, phone, location, bio, quote, socials } = resumeData;
  
  return (
    <AboutSection id="about">
      <AboutContainer>
        <ProfileSection
          variants={profileVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          <SectionTitle>About Me</SectionTitle>
          
          <BioText>
            {bio.split('\n').map((paragraph: string, index: number) => (
              <motion.p key={index} variants={itemVariants}>
                {paragraph}
              </motion.p>
            ))}
          </BioText>
          
          <QuoteCard variants={itemVariants}>
            <Quote>{quote.text}</Quote>
            <QuoteAuthor>— {quote.author}</QuoteAuthor>
          </QuoteCard>
        </ProfileSection>
        
        <ContactSection
          variants={profileVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
        >
          <SectionTitle>Contact Details</SectionTitle>
          
          <ContactCard variants={itemVariants}>
            <CodeLines>
              {Array.from({ length: 15 }).map((_, i) => (
                <span key={i}>{i + 1}</span>
              ))}
            </CodeLines>
            
            <ContactInfo>
              <ContactItem variants={itemVariants}>
                <FiUser /> <span>{name}</span>
              </ContactItem>
              
              <ContactItem variants={itemVariants}>
                <FiMapPin /> <span>{location}</span>
              </ContactItem>
              
              <ContactItem variants={itemVariants}>
                <FiPhone /> <a href={`tel:${phone}`}>{phone}</a>
              </ContactItem>
              
              <ContactItem variants={itemVariants}>
                <FiMail /> <a href={`mailto:${email}`}>{email}</a>
              </ContactItem>
              
              <ContactItem variants={itemVariants}>
                <FiCalendar /> <span>Available for hire</span>
              </ContactItem>
              
              <ContactItem variants={itemVariants}>
                <FiDownload /> 
                <a 
                  href="/assets/Hesam Javadi Resume.pdf" 
                  target="_blank" 
                  rel="noopener noreferrer"
                  download
                >
                  Download Resume
                </a>
              </ContactItem>
            </ContactInfo>
            
            <SocialLinks>
              <SocialLink 
                href={socials.github} 
                target="_blank" 
                rel="noopener noreferrer"
                variants={itemVariants}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <FiGithub />
              </SocialLink>
              
              <SocialLink 
                href={socials.linkedin} 
                target="_blank" 
                rel="noopener noreferrer"
                variants={itemVariants}
                whileHover={{ scale: 1.1 }}
                whileTap={{ scale: 0.95 }}
              >
                <FiLinkedin />
              </SocialLink>
            </SocialLinks>
          </ContactCard>
        </ContactSection>
      </AboutContainer>
    </AboutSection>
  );
};

export default About; 