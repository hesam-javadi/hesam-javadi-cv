// Single source of truth for every piece of resume content on the site.
// The 3D zones, the themed panels, the plain resume and the PDF all read from here.

export interface Experience {
  id: 'pasargad' | 'parbaz' | 'kasbotech' | 'rahkar'
  company: string
  location: string
  mode?: string
  position: string
  start: string
  end: string | null
  product?: string
  /** The full bullets, for the plain resume and the PDF. */
  responsibilities: string[]
  /** A few short lines that can be read at a glance, for the journey's panels. */
  highlights: string[]
  links?: { text: string; url: string }[]
}

export interface Education {
  id: 'khu' | 'sampad'
  institution: string
  shortName: string
  location: string
  degree: string
  start: string
  end: string
  note?: string
}

export interface SkillGroup {
  category: string
  skills: { name: string; level: number }[]
}

export const resume = {
  name: 'Hesam Javadi',
  firstName: 'Hesam',
  lastName: 'Javadi',
  /** The same name in Persian. */
  nameFa: 'حسام جوادی',
  title: 'Backend Developer',
  headline: 'Backend developer building payment systems at Pasargad.',
  location: 'Tehran, Iran',
  yearsOfExperience: 4,
  contact: {
    phone: '+98 9907406599',
    email: 'hesamjavadi.023@gmail.com',
    linkedin: 'https://www.linkedin.com/in/hesam-javadi',
    github: 'https://github.com/hesam-javadi',
    website: 'https://www.hesamjavadi.ir/',
  },
  cvUrl: '/assets/Hesam Javadi Resume.pdf',
  summary:
    'I am a software developer specializing in backend development and have four years of relevant experience. My primary motivation in my career is building, executing, and succeeding with software. I am a motivated learner, confident in quickly acquiring any skills needed for my field. I enjoy working in teams, learning from others in my field or related areas, and growing alongside them. I am passionate about collaborating with my teammates and supporting them, even in small ways, to drive projects forward more efficiently. Learning opportunities in a work environment are significant, and I believe in continuously staying up-to-date.',
  shortBio:
    'I build the backend: APIs, databases, workflows and the integrations between them. Mostly C# and ASP.NET Core, currently on payments.',
  /** Who this is, in one line per language: the plain resume and the page's own HTML show both.
   *  The left-to-right mark keeps the # after the C inside Persian text. */
  identity: {
    en: 'Hesam Javadi is a software engineer and .NET backend developer in Tehran, working with C# and ASP.NET Core.',
    fa: 'حسام جوادی، برنامه‌نویس و توسعه‌دهنده بک‌اند دات‌نت در تهران، متخصص C#\u200e و ASP.NET Core.',
  },
  experiences: [
    {
      id: 'pasargad',
      company: 'Pasargad Electronic Payment',
      location: 'Tehran, IR',
      mode: 'On-site',
      position: 'Software Developer (Back-End)',
      start: 'June 2026',
      end: null,
      product: 'MMS (Merchant Management System)',
      highlights: [
        'Backend for MMS: onboarding merchants, shops and POS terminals',
        'Registration and change-request workflows with tracking and retries',
        'Integrations with Shaparak, the payment switch and identity checks',
      ],
      responsibilities: [
        'Build backend services for MMS (Merchant Management System), the platform that registers and manages merchants, shops and payment terminals.',
        'Implement multi-step registration and change-request workflows (IBANs, shop details, terminal activation) with status tracking and retries.',
        'Integrate MMS with Shaparak and the payment switch to register merchants and track their approval status.',
        'Connect identity and address checks (Shahkar, postal code) to the merchant onboarding flow.',
      ],
    },
    {
      id: 'parbaz',
      company: 'Bonyan Pishtazan Parbaz',
      location: 'Tehran, IR',
      position: 'Software Developer (Back-End)',
      start: 'April 2024',
      end: 'May 2026',
      highlights: [
        'REST API and database for flight software',
        'Unit and integration tests',
        'Jenkins CI/CD to IIS, plus logging',
      ],
      responsibilities: [
        'Collaborated in building and developing flight-related software as a Back-End developer',
        'Responsible for creating the REST API to facilitate client communication with the software',
        'Tasked with building, managing, and developing the database',
        'Collaborated on implementing unit tests and integration tests for the software',
        'Assisted in designing and implementing CI/CD pipelines (with Jenkins) for deploying and managing projects on Windows IIS',
        'Responsible for implementing logging in the software',
      ],
    },
    {
      id: 'kasbotech',
      company: 'Kasbotech',
      location: 'Tehran, IR',
      position: 'Software Developer (Back-End)',
      start: 'August 2023',
      end: 'March 2024',
      product: 'TradeOne',
      highlights: [
        'Request-processing and storage modules for TradeOne',
        'Inter-service communication and log analysis',
        'A demo trading mode for new users',
      ],
      responsibilities: [
        'Collaborated on the TradeOne project in the financial sector',
        'Contributed to the implementation and development of modules for request processing and data storage',
        'Responsible for managing inter-service communications',
        'Tasked with log management and analysis',
        "Developed and implemented a demo trading section to help users become familiar with the website's environment",
        'Contributed to the development of the DigiDental website in the field of dental equipment sales',
      ],
      links: [
        { text: 'TradeOne project details', url: 'https://drive.google.com/file/d/1n0Vl8G4q4cIpGTjXdK7N_AwsnJ42upvh/view' },
        { text: 'DigiDental website', url: 'https://www.digidentall.org' },
      ],
    },
    {
      id: 'rahkar',
      company: 'Rahkar Mofid Pardaz',
      location: 'Tehran, IR',
      position: 'Software Developer (Back-End)',
      start: 'February 2021',
      end: 'February 2022',
      highlights: [
        'Synced products across SafirKala, Pakhsh and DigiKala',
        'Webhook API service that stores product data',
        'Windows app for managing products',
      ],
      responsibilities: [
        'Responsible for building and developing the Rahkar Mofid software solution to integrate product management across the websites SafirKala, Pakhsh, and DigiKala',
        'Developed and implemented an API service for connecting with the webhooks of these three websites and storing product information',
        'Developed a Google Sheets script for updating inventory and prices',
        'Built and developed a comprehensive Windows application for complete management of products and their updates',
      ],
      links: [
        { text: 'Rahkar Mofid work sample', url: 'https://drive.google.com/file/d/1aDB9vWxvRgmhLFo7fPyS3iieN1U1I9BY/view' },
      ],
    },
  ] satisfies Experience[],
  education: [
    {
      id: 'khu',
      institution: 'Kharazmi University (KHU)',
      shortName: 'Kharazmi University',
      location: 'Karaj, IR',
      degree: 'Computer Science',
      start: 'September 2023',
      end: 'Expected June 2027',
    },
    {
      id: 'sampad',
      institution: 'National Organization for Development of Exceptional Talents (Sampad)',
      shortName: 'Sampad',
      location: 'Tehran, IR',
      degree: 'Diploma of Mathematics',
      start: 'September 2019',
      end: 'June 2023',
      note: 'Graduated with Distinction',
    },
  ] satisfies Education[],
  skills: [
    {
      category: 'Languages & frameworks',
      skills: [
        { name: 'C#', level: 95 },
        { name: 'ASP.NET Core', level: 95 },
        { name: 'EF Core', level: 95 },
        { name: 'gRPC', level: 60 },
        { name: 'WPF', level: 60 },
      ],
    },
    {
      category: 'Data',
      skills: [
        { name: 'SQL Server', level: 85 },
        { name: 'T-SQL', level: 65 },
        { name: 'MongoDB', level: 65 },
        { name: 'Redis', level: 50 },
      ],
    },
    {
      category: 'Messaging & jobs',
      skills: [
        { name: 'RabbitMQ', level: 50 },
        { name: 'Hangfire', level: 70 },
      ],
    },
    {
      category: 'Delivery & tools',
      skills: [
        { name: 'Git', level: 90 },
        { name: 'Jenkins', level: 70 },
        { name: 'IIS', level: 75 },
        { name: 'Windows Server', level: 70 },
        { name: 'Selenium', level: 90 },
        { name: 'HTML & CSS', level: 65 },
      ],
    },
    {
      category: 'Practices',
      skills: [
        { name: 'SOLID', level: 90 },
        { name: 'Design patterns', level: 85 },
        { name: 'MVC', level: 95 },
        { name: 'System & database design', level: 70 },
        { name: 'Unit testing', level: 75 },
        { name: 'Integration testing', level: 60 },
        { name: 'JWT authentication', level: 75 },
      ],
    },
  ] satisfies SkillGroup[],
}

export type Resume = typeof resume

export const formatPeriod = (start: string, end: string | null) => `${start} – ${end ?? 'Present'}`

export const experienceById = (id: Experience['id']) => resume.experiences.find((e) => e.id === id)!
