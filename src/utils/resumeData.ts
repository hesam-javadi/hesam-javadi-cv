import { ProfileData } from '../types';

const resumeData: ProfileData = {
  name: "Hesam Javadi",
  title: "Software Developer (Back-End)",
  email: "hesamjavadi.023@gmail.com",
  phone: "+98 9907406599",
  location: "Tehran, Iran",
  contact: {
    phone: "+98 9907406599",
    email: "hesamjavadi.023@gmail.com",
    linkedin: "https://www.linkedin.com/in/hesam-javadi",
    website: "https://hesamjavadi.ir"
  },
  summary: "I am a software developer specializing in backend development and have over three years of relevant experience. My primary motivation in my career is building, executing, and succeeding with software. I am a motivated learner, confident in quickly acquiring any skills needed for my field. I enjoy working in teams, learning from others in my field or related areas, and growing alongside them. I am passionate about collaborating with my teammates and supporting them, even in small ways, to drive projects forward more efficiently. Learning opportunities in a work environment are significant, and I believe in continuously staying up-to-date.",
  bio: "I am a software developer specializing in backend development with over three years of experience creating robust, scalable solutions.\n\nMy expertise lies in C# and ASP.NET Core, where I've built everything from REST APIs to comprehensive software systems. I'm passionate about clean code, efficient database design, and creating software that solves real-world problems.\n\nI thrive in collaborative environments and enjoy tackling complex challenges that push me to expand my knowledge. Currently pursuing my Computer Science degree at Kharazmi University, I balance my academic studies with professional development.",
  quote: {
    text: "Clean code always looks like it was written by someone who cares.",
    author: "Robert C. Martin"
  },
  socials: {
    github: "https://github.com/hesam-javadi",
    linkedin: "https://www.linkedin.com/in/hesam-javadi"
  },
  experiences: [
    {
      company: "Bonyan Pishtazan Parbaz",
      location: "Tehran, IR",
      position: "Software Developer (Back-End)",
      period: "April 2024 - Present",
      responsibilities: [
        "Collaborated in building and developing flight-related software as a Back-End developer",
        "Responsible for creating the REST API to facilitate client communication with the software",
        "Tasked with building, managing, and developing the database",
        "Collaborated on implementing unit tests and integration tests for the software",
        "Assisted in designing and implementing CI/CD pipelines (with Jenkins) for deploying and managing projects on Windows IIS",
        "Responsible for implementing logging in the software"
      ]
    },
    {
      company: "Kasbotech",
      location: "Tehran, IR",
      position: "Software Developer (Back-End)",
      period: "August 2023 - March 2024",
      responsibilities: [
        "Collaborated on the TradeOne project in the financial sector",
        "Contributed to the implementation and development of modules for request processing and data storage",
        "Responsible for managing inter-service communications",
        "Tasked with log management and analysis",
        "Developed and implemented a demo trading section to help users become familiar with the website's environment"
      ],
      links: [
        { text: "TradeOne project", url: "https://drive.google.com/file/d/1n0Vl8G4q4cIpGTjXdK7N_AwsnJ42upvh/view" },
        { text: "DigiDental website", url: "https://www.digidentall.org" }
      ]
    },
    {
      company: "Rahkar Mofid Pardaz",
      location: "Tehran, IR",
      position: "Software Developer (Back-End)",
      period: "February 2021 - February 2022",
      responsibilities: [
        "Responsible for building and developing the Rahkar Mofid software solution to integrate product management across the websites SafirKala, Pakhsh, and DigiKala",
        "Developed and implemented an API service for connecting with the webhooks of these three websites and storing product information",
        "Developed a Google Sheets script for updating inventory and prices",
        "Built and developed a comprehensive Windows application for complete management of products and their updates"
      ],
      links: [
        { text: "Rahkar Mofid project", url: "https://drive.google.com/file/d/1aDB9vWxvRgmhLFo7fPyS3iieN1U1I9BY/view" }
      ]
    },
    {
      company: "Hillz dealer",
      location: "Toronto, CA (Remote)",
      position: "Automation Developer",
      period: "November 2020 - February 2021",
      responsibilities: [
        "Responsible for automating the ad submission process on Craigslist and Facebook Marketplace",
        "Developed and implemented a Windows application for easier monitoring of the robot's progress and recording user issues"
      ]
    }
  ],
  education: [
    {
      institution: "Kharazmi University (KHU)",
      location: "Karaj, IR",
      degree: "Computer Science",
      period: "September 2023 - June 2027",
      distinction: "Graduated with Distinction"
    },
    {
      institution: "National Organization for Development of Exceptional Talents (Sampad)",
      location: "Tehran, Iran",
      degree: "Diploma of Mathematics",
      period: "September 2019 - June 2023",
      distinction: "Graduated with Distinction"
    }
  ],
  skills: [
    {
      category: "Programming Languages & Frameworks",
      skills: [
        { name: "C#", level: 95 },
        { name: "ASP.NET Core", level: 95 },
        { name: "Entity Framework Core (EF Core)", level: 95 }
      ]
    },
    {
      category: "Databases",
      skills: [
        { name: "Microsoft SQL Server", level: 85 },
        { name: "MongoDB", level: 65 },
        { name: "T-SQL", level: 65 },
        { name: "Redis", level: 50 }
      ]
    },
    {
      category: "Tools & Technologies",
      skills: [
        { name: "IIS", level: 75 },
        { name: "GIT", level: 90 },
        { name: "Selenium", level: 90 },
        { name: "Windows Server", level: 70 },
        { name: "HTML & CSS", level: 65 },
        { name: "Jenkins", level: 70 },
        { name: "RabbitMQ", level: 50 }
      ]
    },
    {
      category: "Concepts & Methodologies",
      skills: [
        { name: "Unit Testing", level: 75 },
        { name: "Integration Testing", level: 60 },
        { name: "MVC Architecture", level: 95 },
        { name: "Design Patterns", level: 85 },
        { name: "System and Database Design", level: 70 },
        { name: "SOLID", level: 90 },
        { name: "Authentication Methods (JWT)", level: 75 },
        { name: "GRPC", level: 60 },
        { name: "Background Jobs (Hangfire)", level: 70 },
        { name: "Windows Application (WPF)", level: 60 }
      ]
    }
  ]
};

export default resumeData; 