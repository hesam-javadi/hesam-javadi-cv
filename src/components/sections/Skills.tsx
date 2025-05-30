import { useState, useRef, useEffect } from 'react';
import styled from 'styled-components';
import { motion } from 'framer-motion';
import resumeData from '../../utils/resumeData';
import { FiTool, FiCode, FiDatabase, FiServer, FiLayers, FiChevronRight, FiChevronDown } from 'react-icons/fi';

const SkillsSection = styled.section`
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

const SkillsContainer = styled.div`
  max-width: 1200px;
  margin: 0 auto;
  position: relative;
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

const CategoryTabs = styled(motion.div)`
  display: flex;
  justify-content: center;
  gap: 1rem;
  margin-bottom: 4rem;
  flex-wrap: wrap;
  
  @media (max-width: 768px) {
    display: none;
  }
`;

const MobileCategorySelector = styled.div`
  display: none;
  width: 100%;
  margin-bottom: 3rem;
  
  @media (max-width: 768px) {
    display: block;
    position: sticky;
    top: var(--header-height);
    z-index: 50;
    padding: 1rem 0 1.5rem;
    background-color: var(--background);
    
    &:after {
      content: "";
      position: absolute;
      bottom: 0;
      left: 0;
      right: 0;
      height: 15px;
      background: linear-gradient(to bottom, var(--background), transparent);
      pointer-events: none;
    }
  }
`;

const MobileDropdown = styled.div`
  position: relative;
  width: 100%;
`;

const DropdownButton = styled.button`
  width: 100%;
  background: linear-gradient(145deg, #232323, #1a1a1a);
  color: var(--foreground);
  border: none;
  border-radius: 12px;
  padding: 1rem 1.5rem;
  font-size: 1rem;
  font-family: inherit;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  box-shadow: 0 5px 15px rgba(0, 0, 0, 0.2);
  border-bottom: 2px solid var(--primary);
  
  .active-category {
    display: flex;
    align-items: center;
    gap: 0.75rem;
    color: var(--primary);
    font-weight: 600;
  }
  
  .dropdown-icon {
    transition: transform 0.3s ease;
    color: var(--primary);
  }
  
  &[aria-expanded="true"] .dropdown-icon {
    transform: rotate(180deg);
  }
  
  &:before {
    content: "Select Category";
    position: absolute;
    top: -1.2rem;
    left: 0;
    font-size: 0.8rem;
    color: var(--primary);
    opacity: 0.9;
  }
`;

const DropdownMenu = styled(motion.div)`
  position: absolute;
  top: calc(100% + 0.5rem);
  left: 0;
  width: 100%;
  background: linear-gradient(145deg, #232323, #1a1a1a);
  border-radius: 12px;
  padding: 0.5rem;
  z-index: 51;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.3);
  overflow: hidden;
`;

const DropdownItem = styled.button<{ isActive: boolean }>`
  width: 100%;
  text-align: left;
  background: ${({ isActive }) => isActive ? 'rgba(86, 156, 214, 0.1)' : 'transparent'};
  color: ${({ isActive }) => isActive ? 'var(--primary)' : 'var(--foreground)'};
  border: none;
  border-radius: 8px;
  padding: 0.75rem 1rem;
  font-size: 0.95rem;
  font-family: inherit;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
  margin-bottom: 0.25rem;
  transition: all 0.2s ease;
  
  &:last-child {
    margin-bottom: 0;
  }
  
  &:hover {
    background: rgba(86, 156, 214, 0.1);
  }
  
  svg {
    color: ${({ isActive }) => isActive ? 'var(--primary)' : 'var(--foreground)'};
  }
`;

const CategoryTab = styled(motion.button)<{ isActive: boolean }>`
  background: ${({ isActive }) => isActive 
    ? 'linear-gradient(90deg, var(--primary), var(--secondary))' 
    : 'linear-gradient(145deg, #232323, #1a1a1a)'};
  color: ${({ isActive }) => isActive ? 'white' : 'var(--foreground)'};
  border: none;
  border-radius: 50px;
  padding: 0.75rem 1.5rem;
  font-size: 1rem;
  font-family: inherit;
  display: flex;
  align-items: center;
  gap: 0.75rem;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: ${({ isActive }) => isActive 
    ? '0 10px 20px rgba(86, 156, 214, 0.3)' 
    : '0 5px 15px rgba(0, 0, 0, 0.2)'};
  white-space: nowrap;
  flex-shrink: 0;
  
  &:hover {
    transform: translateY(-3px);
    box-shadow: ${({ isActive }) => isActive 
      ? '0 15px 30px rgba(86, 156, 214, 0.4)' 
      : '0 10px 20px rgba(0, 0, 0, 0.3)'};
  }
  
  svg {
    font-size: 1.25rem;
  }
  
  @media (max-width: 768px) {
    padding: 0.6rem 1.2rem;
    font-size: 0.9rem;
    
    svg {
      font-size: 1.1rem;
    }
  }
`;

const SkillsGrid = styled(motion.div)`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  gap: 2rem;
  width: 100%;
  
  @media (max-width: 768px) {
    grid-template-columns: 1fr;
  }
`;

const SkillCard = styled(motion.div)`
  background: linear-gradient(145deg, #232323, #1a1a1a);
  border-radius: 12px;
  padding: 2rem;
  box-shadow: 0 10px 30px -15px rgba(0, 0, 0, 0.3);
  position: relative;
  overflow: hidden;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  
  &:hover {
    transform: translateY(-5px);
    box-shadow: 0 15px 35px -15px rgba(0, 0, 0, 0.4);
  }
`;

const SkillHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 2rem;
`;

const SkillName = styled.h3`
  color: var(--primary);
  font-size: 1.2rem;
  position: relative;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  
  svg {
    color: var(--secondary);
    font-size: 1rem;
  }
`;

const SkillPercentage = styled.div`
  color: var(--secondary);
  font-family: 'JetBrains Mono', 'Fira Code', monospace;
  font-size: 1.25rem;
  font-weight: 700;
`;

const SkillLevelContainer = styled.div`
  margin-top: 1rem;
`;

const SkillLevel = styled.div`
  height: 8px;
  width: 100%;
  background-color: rgba(255, 255, 255, 0.1);
  border-radius: 50px;
  position: relative;
  overflow: hidden;
`;

const SkillProgress = styled(motion.div)<{ level: number }>`
  position: absolute;
  top: 0;
  left: 0;
  height: 100%;
  width: ${({ level }) => `${level}%`};
  background: linear-gradient(90deg, var(--primary), var(--secondary));
  border-radius: 50px;
`;

const NoSkillsMessage = styled.div`
  text-align: center;
  color: var(--foreground);
  opacity: 0.7;
  padding: 3rem;
  width: 100%;
  background: linear-gradient(145deg, #232323, #1a1a1a);
  border-radius: 12px;
  
  p {
    margin-bottom: 1rem;
    font-size: 1.2rem;
  }
`;

// Helper function to get the icon for a category
const getCategoryIcon = (category: string) => {
  switch(category.toLowerCase()) {
    case 'programming languages & frameworks':
      return <FiCode />;
    case 'databases':
      return <FiDatabase />;
    case 'tools & technologies':
      return <FiServer />;
    case 'concepts & methodologies':
      return <FiTool />;
    default:
      return <FiLayers />;
  }
};

const categoryVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      staggerChildren: 0.1
    }
  }
};

const tabVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { duration: 0.5 }
  }
};

const gridVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.1,
      duration: 0.5
    }
  }
};

const cardVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: { 
    opacity: 1, 
    y: 0,
    transition: { 
      duration: 0.3,
      ease: "easeOut"
    }
  }
};

const progressVariants = {
  hidden: { width: 0 },
  visible: (level: number) => ({
    width: `${level}%`,
    transition: { duration: 1, ease: "easeOut" }
  })
};

const Skills = () => {
  const { skills } = resumeData;
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const skillsGridRef = useRef<HTMLDivElement>(null);
  const [isMobile, setIsMobile] = useState(false);
  
  // Check if viewport is mobile
  useEffect(() => {
    const checkIfMobile = () => {
      setIsMobile(window.innerWidth <= 768);
    };
    
    // Initial check
    checkIfMobile();
    
    // Add event listener for resize
    window.addEventListener('resize', checkIfMobile);
    
    // Cleanup
    return () => window.removeEventListener('resize', checkIfMobile);
  }, []);
  
  // If skills is an array of categories
  const isSkillCategorized = Array.isArray(skills) && skills.length > 0 && 'category' in skills[0];
  
  // Get all categories if skills are categorized
  const categories = isSkillCategorized 
    ? (skills as { category: string, skills: { name: string, level?: number }[] }[]).map(cat => cat.category) 
    : [];
  
  // Filter skills based on active category
  const filteredSkills = isSkillCategorized && activeCategory 
    ? (skills as { category: string, skills: { name: string, level?: number }[] }[])
        .find(cat => cat.category === activeCategory)?.skills || []
    : isSkillCategorized 
      ? (skills as { category: string, skills: { name: string, level?: number }[] }[])[0]?.skills || []
      : (skills as { name: string, level?: number }[]);
  
  // Ensure we're working with a new array reference each time for proper re-rendering
  const skillsToDisplay = [...filteredSkills];
  
  // Set initial active category
  if (isSkillCategorized && categories.length > 0 && activeCategory === null) {
    setActiveCategory(categories[0]);
  }
  
  const toggleDropdown = () => {
    setIsDropdownOpen(!isDropdownOpen);
  };
  
  const handleCategorySelect = (category: string) => {
    setActiveCategory(category);
    setIsDropdownOpen(false);
    
    // Scroll to the top of the skills grid if on mobile
    if (isMobile && skillsGridRef.current) {
      // Use setTimeout to ensure this happens after the state update and re-render
      setTimeout(() => {
        const stickyOffset = document.querySelector('.mobile-category-selector')?.getBoundingClientRect().height || 0;
        const gridTop = skillsGridRef.current!.getBoundingClientRect().top + window.scrollY - stickyOffset - 20;
        window.scrollTo({
          top: gridTop,
          behavior: 'smooth'
        });
      }, 100);
    }
  };

  // Desktop category click handler (separate from mobile)
  const handleDesktopCategoryClick = (category: string) => {
    setActiveCategory(category);
  };
  
  return (
    <SkillsSection id="skills">
      <SkillsContainer>
        <SectionHeader>
          <SectionTitle
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            viewport={{ once: true }}
          >
            Technical Skills
          </SectionTitle>
          <SectionSubtitle
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            viewport={{ once: true }}
          >
            A comprehensive overview of my technical capabilities and proficiency levels in various technologies.
          </SectionSubtitle>
        </SectionHeader>
        
        {isSkillCategorized && (
          <>
            <CategoryTabs
              variants={categoryVariants}
              initial="hidden"
              whileInView="visible"
              viewport={{ once: true }}
            >
              {categories.map((category, index) => (
                <CategoryTab 
                  key={index}
                  isActive={category === activeCategory}
                  onClick={() => handleDesktopCategoryClick(category)}
                  variants={tabVariants}
                >
                  {getCategoryIcon(category)}
                  {category}
                </CategoryTab>
              ))}
            </CategoryTabs>
            
            <MobileCategorySelector className="mobile-category-selector">
              <MobileDropdown>
                <DropdownButton 
                  onClick={toggleDropdown}
                  aria-expanded={isDropdownOpen}
                >
                  <span className="active-category">
                    {getCategoryIcon(activeCategory || '')}
                    {activeCategory}
                  </span>
                  <FiChevronDown className="dropdown-icon" size={20} />
                </DropdownButton>
                
                {isDropdownOpen && (
                  <DropdownMenu
                    initial={{ opacity: 0, y: -10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                  >
                    {categories.map((category, index) => (
                      <DropdownItem
                        key={index}
                        isActive={category === activeCategory}
                        onClick={() => handleCategorySelect(category)}
                      >
                        {getCategoryIcon(category)}
                        {category}
                      </DropdownItem>
                    ))}
                  </DropdownMenu>
                )}
              </MobileDropdown>
            </MobileCategorySelector>
          </>
        )}
        
        <SkillsGrid
          ref={skillsGridRef}
          variants={gridVariants}
          initial="hidden"
          animate="visible"
          key={activeCategory}
        >
          {skillsToDisplay.length > 0 ? (
            skillsToDisplay.map((skill, index) => (
              <SkillCard
                key={`${activeCategory}-${index}`}
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                custom={index}
              >
                <SkillHeader>
                  <SkillName>
                    <FiChevronRight />
                    {skill.name}
                  </SkillName>
                  {skill.level !== undefined && (
                    <SkillPercentage>{skill.level}%</SkillPercentage>
                  )}
                </SkillHeader>
                
                {skill.level !== undefined && (
                  <SkillLevelContainer>
                    <SkillLevel>
                      <SkillProgress 
                        level={skill.level}
                        variants={progressVariants}
                        initial="hidden"
                        whileInView="visible"
                        viewport={{ once: true }}
                        custom={skill.level}
                      />
                    </SkillLevel>
                  </SkillLevelContainer>
                )}
              </SkillCard>
            ))
          ) : (
            <NoSkillsMessage>
              <p>No skills found in this category.</p>
            </NoSkillsMessage>
          )}
        </SkillsGrid>
      </SkillsContainer>
    </SkillsSection>
  );
};

export default Skills; 