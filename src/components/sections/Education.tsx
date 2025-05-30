import styled from 'styled-components';
import { motion } from 'framer-motion';
import { FiAward, FiMapPin, FiCalendar, FiBookOpen } from 'react-icons/fi';
import resumeData from '../../utils/resumeData';

const EducationSection = styled.section`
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

const EducationContainer = styled.div`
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

const EducationGrid = styled(motion.div)`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(350px, 1fr));
  gap: 2.5rem;
  
  @media (max-width: 400px) {
    grid-template-columns: 1fr;
  }
`;

const EducationCard = styled(motion.div)`
  background: linear-gradient(145deg, #232323, #1a1a1a);
  border-radius: 12px;
  overflow: hidden;
  position: relative;
  box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.3);
  height: 100%;
  display: flex;
  flex-direction: column;
  
  &:before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 6px;
    background: linear-gradient(90deg, var(--primary), var(--secondary));
  }
`;

const EducationHeader = styled.div`
  padding: 2rem 2rem 1rem;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
`;

const EducationIcon = styled.div`
  background: linear-gradient(45deg, var(--primary), var(--secondary));
  width: 70px;
  height: 70px;
  border-radius: 50%;
  display: flex;
  justify-content: center;
  align-items: center;
  margin-bottom: 1.5rem;
  box-shadow: 0 10px 20px rgba(86, 156, 214, 0.3);
  
  svg {
    color: white;
    font-size: 2rem;
  }
`;

const Degree = styled.h3`
  color: var(--primary);
  font-size: 1.5rem;
  margin-bottom: 0.75rem;
`;

const Institution = styled.h4`
  color: var(--foreground);
  font-size: 1.25rem;
  margin-bottom: 1.5rem;
  font-weight: 400;
`;

const EducationContent = styled.div`
  padding: 0 2rem 2rem;
  flex-grow: 1;
  display: flex;
  flex-direction: column;
`;

const EducationDetails = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  margin-bottom: 2rem;
`;

const EducationDetail = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  
  svg {
    color: var(--primary);
    font-size: 1.2rem;
    flex-shrink: 0;
  }
  
  span {
    color: var(--foreground);
    font-size: 1rem;
  }
`;

const Distinction = styled.div`
  margin-top: auto;
  padding-top: 1.5rem;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  
  h5 {
    color: var(--secondary);
    font-size: 1rem;
    margin-bottom: 0.75rem;
    display: flex;
    align-items: center;
    gap: 0.5rem;
    
    svg {
      color: var(--secondary);
      font-size: 1.2rem;
    }
  }
  
  p {
    color: var(--foreground);
    font-size: 1rem;
    margin: 0;
    line-height: 1.6;
    position: relative;
    padding-left: 0.75rem;
    
    &:before {
      content: "";
      position: absolute;
      left: 0;
      top: 0;
      bottom: 0;
      width: 2px;
      background-color: var(--secondary);
      border-radius: 2px;
    }
  }
`;

const cardVariants = {
  hidden: { opacity: 0, y: 50 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: {
      duration: 0.6
    }
  }
};

const containerVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const Education = () => {
  const { education } = resumeData;
  
  return (
    <EducationSection id="education">
      <EducationContainer>
        <SectionHeader>
          <SectionTitle
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Education
          </SectionTitle>
          <SectionSubtitle
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            My academic journey and educational qualifications that have shaped my knowledge and expertise.
          </SectionSubtitle>
        </SectionHeader>
        
        <EducationGrid
          variants={containerVariants}
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.1 }}
        >
          {education.map((edu, index) => (
            <EducationCard
              key={index}
              variants={cardVariants}
            >
              <EducationHeader>
                <EducationIcon>
                  <FiBookOpen />
                </EducationIcon>
                <Degree>{edu.degree}</Degree>
                <Institution>{edu.institution}</Institution>
              </EducationHeader>
              
              <EducationContent>
                <EducationDetails>
                  <EducationDetail>
                    <FiMapPin />
                    <span>{edu.location}</span>
                  </EducationDetail>
                  
                  <EducationDetail>
                    <FiCalendar />
                    <span>{edu.period}</span>
                  </EducationDetail>
                </EducationDetails>
                
                {edu.distinction && (
                  <Distinction>
                    <h5>
                      <FiAward />
                      Achievement
                    </h5>
                    <p>{edu.distinction}</p>
                  </Distinction>
                )}
              </EducationContent>
            </EducationCard>
          ))}
        </EducationGrid>
      </EducationContainer>
    </EducationSection>
  );
};

export default Education; 