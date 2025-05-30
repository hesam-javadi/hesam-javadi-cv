export interface Experience {
  company: string;
  location: string;
  position: string;
  period: string;
  responsibilities: string[];
  links?: { text: string; url: string }[];
}

export interface Education {
  institution: string;
  location: string;
  degree: string;
  period: string;
  distinction?: string;
}

export interface Skill {
  name: string;
  level?: number; // Optional level out of 100
}

export interface SkillCategory {
  category: string;
  skills: Skill[];
}

export interface ProfileData {
  name: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  contact: {
    phone: string;
    email: string;
    linkedin?: string;
    website?: string;
  };
  summary: string;
  bio: string;
  quote: {
    text: string;
    author: string;
  };
  socials: {
    github: string;
    linkedin: string;
  };
  experiences: Experience[];
  education: Education[];
  skills: SkillCategory[] | Skill[];
}

export interface NavItem {
  id: string;
  title: string;
} 