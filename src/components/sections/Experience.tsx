import styled from 'styled-components';
import { motion } from 'framer-motion';
import { FiBriefcase, FiMapPin, FiLink, FiCalendar, FiChevronRight } from 'react-icons/fi';
import resumeData from '../../utils/resumeData';

const ExperienceSection = styled.section`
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

const ExperienceContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
`;

const SectionHeader = styled.div`
  margin-bottom: 4rem;
  text-align: center;
`;

const SectionTitle = styled(motion.h2)`
  color: var(--primary);
  font-size: 2.5rem;
  margin-bottom: 1rem;
  position: relative;
  display: inline-block;
  
  &:after {
    content: '';
    position: absolute;
    bottom: -10px;
    left: 50%;
    transform: translateX(-50%);
    width: 60px;
    height: 3px;
    background-color: var(--primary);
  }
  
  @media (max-width: 768px) {
    font-size: 2rem;
  }
`;

const SectionSubtitle = styled(motion.p)`
  color: var(--foreground);
  font-size: 1.1rem;
  max-width: 600px;
  margin: 0 auto;
  margin-top: 2rem;
  line-height: 1.6;
`;

const ExperienceTimeline = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2rem;
`;

const ExperienceCard = styled(motion.div)`
  background: linear-gradient(145deg, #232323, #1a1a1a);
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.3);
  display: flex;
  flex-direction: column;
  
  @media (min-width: 992px) {
    flex-direction: row;
  }
`;

const ExperienceMetaInfo = styled.div`
  background-color: rgba(86, 156, 214, 0.05);
  padding: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  
  @media (min-width: 992px) {
    width: 30%;
    min-width: 300px;
  }
`;

const CompanyLogo = styled.div`
  width: 60px;
  height: 60px;
  border-radius: 8px;
  background: linear-gradient(45deg, var(--primary), var(--secondary));
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 1rem;
  
  svg {
    color: white;
    font-size: 1.5rem;
  }
`;

const CompanyName = styled.h3`
  color: var(--primary);
  font-size: 1.5rem;
  margin-bottom: 0.5rem;
`;

const Position = styled.h4`
  color: var(--foreground);
  font-size: 1.25rem;
  margin-bottom: 1rem;
`;

const MetaItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  color: var(--foreground);
  font-size: 0.9rem;
  
  svg {
    color: var(--primary);
    font-size: 1.25rem;
    flex-shrink: 0;
  }
`;

const ExperienceDetails = styled.div`
  padding: 2rem;
  flex: 1;
`;

const ResponsibilitiesTitle = styled.h5`
  color: var(--secondary);
  font-size: 1.1rem;
  margin-bottom: 1.5rem;
  position: relative;
  padding-left: 1rem;
  
  &:before {
    content: "";
    position: absolute;
    left: 0;
    top: 0;
    bottom: 0;
    width: 3px;
    background-color: var(--primary);
    border-radius: 3px;
  }
`;

const ResponsibilitiesList = styled.ul`
  padding-left: 0;
  margin-bottom: 2rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const ResponsibilityItem = styled(motion.li)`
  display: flex;
  gap: 0.75rem;
  align-items: flex-start;
  line-height: 1.6;
  list-style: none;
  
  svg {
    color: var(--primary);
    margin-top: 0.25rem;
    flex-shrink: 0;
  }
`;

const ProjectLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 1rem;
  margin-top: 1.5rem;
`;

const ProjectLink = styled(motion.a)`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--primary);
  font-size: 0.9rem;
  text-decoration: none;
  padding: 0.5rem 1rem;
  border-radius: 50px;
  border: 1px solid var(--primary);
  transition: all 0.3s ease;
  
  &:hover {
    background-color: rgba(86, 156, 214, 0.1);
    transform: translateY(-2px);
  }
  
  svg {
    font-size: 1rem;
  }
`;

const cardVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.6,
      when: "beforeChildren",
      staggerChildren: 0.1
    }
  }
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { 
    opacity: 1, 
    x: 0,
    transition: {
      duration: 0.3
    }
  }
};

const Experience = () => {
  const { experiences } = resumeData;
  
  return (
    <ExperienceSection id="experience">
      <ExperienceContainer>
        <SectionHeader>
          <SectionTitle
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Work Experience
          </SectionTitle>
          <SectionSubtitle
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            My professional journey showcasing projects I've worked on and the skills I've developed along the way.
          </SectionSubtitle>
        </SectionHeader>
        
        <ExperienceTimeline>
          {experiences.map((experience, index) => (
            <ExperienceCard
              key={index}
              variants={cardVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true, amount: 0.1 }}
            >
              <ExperienceMetaInfo>
                <CompanyLogo>
                  <FiBriefcase />
                </CompanyLogo>
                
                <div>
                  <CompanyName>{experience.company}</CompanyName>
                  <Position>{experience.position}</Position>
                </div>
                
                <MetaItem>
                  <FiCalendar />
                  <span>{experience.period}</span>
                </MetaItem>
                
                <MetaItem>
                  <FiMapPin />
                  <span>{experience.location}</span>
                </MetaItem>
              </ExperienceMetaInfo>
              
              <ExperienceDetails>
                <ResponsibilitiesTitle>Key Responsibilities</ResponsibilitiesTitle>
                <ResponsibilitiesList>
                  {experience.responsibilities.map((responsibility, idx) => (
                    <ResponsibilityItem 
                      key={idx}
                      variants={itemVariants}
                    >
                      <FiChevronRight />
                      <span>{responsibility}</span>
                    </ResponsibilityItem>
                  ))}
                </ResponsibilitiesList>
                
                {experience.links && (
                  <ProjectLinks>
                    {experience.links.map((link, idx) => (
                      <ProjectLink 
                        key={idx} 
                        href={link.url} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                      >
                        <FiLink />
                        <span>{link.text}</span>
                      </ProjectLink>
                    ))}
                  </ProjectLinks>
                )}
              </ExperienceDetails>
            </ExperienceCard>
          ))}
        </ExperienceTimeline>
      </ExperienceContainer>
    </ExperienceSection>
  );
};

export default Experience; 