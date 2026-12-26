// CareerMatch AI – Demo Job Data
// These are illustrative demo values only. After backend integration,
// job recommendations and match scores will be calculated dynamically.

export const demoJobs = [
  {
    id: 1,
    title: 'Data Analyst',
    company: 'TechCorp Solutions',
    location: 'Remote',
    type: 'Full Time',
    experience: 'Entry Level',
    experienceLevel: 'Entry Level',
    category: 'Data Science',
    salary: '₹6.5L – ₹10L / yr',
    postedDate: '2 days ago',
    matchScore: 95,
    description:
      'Interpret complex business datasets, build statistical models, and deliver automated KPI dashboards that drive executive product decisions.',
    fullDescription:
      'We are looking for a Data Analyst to join our growing analytics team. You will be responsible for interpreting data, analyzing results using statistical techniques, and providing ongoing reports to help drive strategic business decisions. You will work closely with product and business stakeholders to turn raw data into actionable intelligence.',
    requiredSkills: ['Python', 'SQL', 'Excel', 'Statistics', 'Power BI'],
    preferredSkills: ['Power BI', 'Tableau', 'Pandas', 'Machine Learning'],
    educationRequirements:
      "Bachelor's degree in Computer Science, Data Science, Statistics, or related field",
    matchedSkills: ['Python', 'SQL', 'Excel', 'Statistics'],
    missingSkills: ['Power BI', 'Tableau'],
    matchBreakdown: { skills: 95, experience: 92, education: 96 },
    saved: true,
  },
  {
    id: 2,
    title: 'Python Developer',
    company: 'DataFlow Inc',
    location: 'New York',
    type: 'Full Time',
    experience: 'Mid Level',
    experienceLevel: 'Mid Level',
    category: 'Development',
    salary: '₹8L – ₹14L / yr',
    postedDate: '1 day ago',
    matchScore: 91,
    description:
      'Design and build high-throughput Python backend services, RESTful APIs, and data automation pipelines in a modern cloud environment.',
    fullDescription:
      'Join our engineering team as a Python Developer. You will build scalable applications, APIs, and microservices using modern Python frameworks. We need someone who can design high-performance backend systems, write clean and maintainable code, and collaborate effectively across engineering teams.',
    requiredSkills: ['Python', 'REST APIs', 'SQL', 'Git', 'Django'],
    preferredSkills: ['Docker', 'FastAPI', 'AWS', 'Redis'],
    educationRequirements:
      "Bachelor's degree in Computer Science or equivalent practical experience",
    matchedSkills: ['Python', 'REST APIs', 'SQL', 'Git'],
    missingSkills: ['Django', 'Docker'],
    matchBreakdown: { skills: 91, experience: 89, education: 93 },
    saved: false,
  },
  {
    id: 3,
    title: 'Machine Learning Engineer',
    company: 'Innovate Labs',
    location: 'Remote',
    type: 'Full Time',
    experience: 'Mid Level',
    experienceLevel: 'Mid Level',
    category: 'Data Science',
    salary: '₹12L – ₹18L / yr',
    postedDate: '3 days ago',
    matchScore: 92,
    description:
      'Build and deploy ML models that power intelligent recommendation systems, predictive analytics, and automated NLP workflows.',
    fullDescription:
      'Build and deploy ML models that power intelligent features across our product suite. Work on recommendation systems, NLP, and predictive analytics. You will collaborate with data scientists and backend engineers to bring machine learning models from experimentation to production.',
    requiredSkills: ['Python', 'Machine Learning', 'Scikit-learn', 'SQL', 'TensorFlow'],
    preferredSkills: ['Deep Learning', 'PyTorch', 'MLOps', 'Docker'],
    educationRequirements:
      "Bachelor's or Master's degree in Computer Science, AI/ML, or related quantitative field",
    matchedSkills: ['Python', 'Machine Learning', 'Scikit-learn', 'SQL', 'Statistics'],
    missingSkills: ['TensorFlow', 'Deep Learning'],
    matchBreakdown: { skills: 92, experience: 90, education: 94 },
    saved: false,
  },
  {
    id: 4,
    title: 'Business Intelligence Analyst',
    company: 'Analytics Pro',
    location: 'San Francisco',
    type: 'Full Time',
    experience: 'Entry Level',
    experienceLevel: 'Entry Level',
    category: 'Business',
    salary: '₹7L – ₹11L / yr',
    postedDate: '4 days ago',
    matchScore: 87,
    description:
      'Transform enterprise data into self-service executive dashboards, KPI frameworks, and automated analytical reports.',
    fullDescription:
      'Transform raw data into actionable business insights. Build dashboards, reports, and data pipelines that drive company-wide decision making across departments. You will partner with leadership teams to define KPIs and surface growth opportunities.',
    requiredSkills: ['SQL', 'Excel', 'Data Analysis', 'Power BI', 'Tableau'],
    preferredSkills: ['Python', 'ETL', 'Data Warehousing'],
    educationRequirements:
      "Bachelor's degree in Business Analytics, Computer Science, or Economics",
    matchedSkills: ['SQL', 'Excel', 'Data Analysis', 'Python'],
    missingSkills: ['Power BI', 'Tableau'],
    matchBreakdown: { skills: 87, experience: 85, education: 90 },
    saved: false,
  },
  {
    id: 5,
    title: 'Web Developer',
    company: 'CreativeStack',
    location: 'Remote',
    type: 'Full Time',
    experience: 'Entry Level',
    experienceLevel: 'Entry Level',
    category: 'Development',
    salary: '₹5.5L – ₹9L / yr',
    postedDate: '5 days ago',
    matchScore: 81,
    description:
      'Create responsive, accessible, and high-performance web interfaces using React, modern JavaScript, and clean component architecture.',
    fullDescription:
      'Create beautiful, responsive web applications for our clients. Work with modern JavaScript frameworks and collaborate with UI/UX designers to bring interactive web experiences to life with high performance and cross-browser reliability.',
    requiredSkills: ['HTML/CSS', 'JavaScript', 'React', 'Git', 'TypeScript'],
    preferredSkills: ['TypeScript', 'Next.js', 'Tailwind CSS'],
    educationRequirements:
      "Bachelor's degree in Computer Science or strong frontend portfolio",
    matchedSkills: ['HTML/CSS', 'JavaScript', 'React', 'Git'],
    missingSkills: ['TypeScript', 'Next.js'],
    matchBreakdown: { skills: 81, experience: 79, education: 86 },
    saved: false,
  },
  {
    id: 6,
    title: 'Full Stack Developer',
    company: 'DevHouse',
    location: 'Bangalore',
    type: 'Full Time',
    experience: 'Mid Level',
    experienceLevel: 'Mid Level',
    category: 'Development',
    salary: '₹9L – ₹15L / yr',
    postedDate: '1 week ago',
    matchScore: 79,
    description:
      'Build end-to-end SaaS product features across React frontends, Node.js/Python APIs, and relational database architectures.',
    fullDescription:
      'Build end-to-end features for our SaaS platform. Work across the stack with React, Node.js, Python, and PostgreSQL in an agile environment. You will own feature delivery from database schema design to responsive frontend implementation.',
    requiredSkills: ['JavaScript', 'React', 'Python', 'SQL', 'Node.js', 'MongoDB'],
    preferredSkills: ['TypeScript', 'Docker', 'CI/CD'],
    educationRequirements: "Bachelor's degree in Computer Science or equivalent",
    matchedSkills: ['JavaScript', 'React', 'Python', 'SQL', 'Git'],
    missingSkills: ['Node.js', 'MongoDB', 'Docker'],
    matchBreakdown: { skills: 79, experience: 76, education: 84 },
    saved: false,
  },
];

export const jobCategories = [
  'All Categories',
  'Data Science',
  'Development',
  'Business',
];

export const experienceLevels = [
  'All Levels',
  'Entry Level',
  'Mid Level',
  'Senior',
];

export const locations = [
  'All Locations',
  'Remote',
  'New York',
  'San Francisco',
  'Bangalore',
];

export const jobLocations = locations;
