import 'dotenv/config';
import { applicationDefault, initializeApp } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

if (!process.env.FIREBASE_PROJECT_ID) throw new Error('Set FIREBASE_PROJECT_ID before seeding.');
initializeApp({ credential: applicationDefault(), projectId: process.env.FIREBASE_PROJECT_ID });
const db = getFirestore();
const slug = value => value.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const catalog = {
  'Software & Application Development': ['Software Engineer', 'Frontend Developer', 'Backend Developer', 'Full Stack Developer', 'Java Developer', 'Python Developer', 'C++ Developer', 'Mobile Application Developer', 'iOS Developer', 'Android Developer'],
  'Cloud Computing': ['Cloud Engineer', 'AWS Engineer', 'Azure Engineer', 'Google Cloud Engineer', 'Cloud Architect'],
  'DevOps & Platform Engineering': ['DevOps Engineer', 'Site Reliability Engineer', 'Platform Engineer', 'Kubernetes Engineer', 'CI/CD Engineer'],
  'Infrastructure & Networking': ['Network Engineer', 'System Administrator', 'Infrastructure Engineer', 'Network Architect'],
  'Data & Analytics': ['Data Analyst', 'Data Scientist', 'Data Engineer', 'Business Intelligence Developer', 'Analytics Engineer'],
  'Artificial Intelligence & Machine Learning': ['AI Engineer', 'Machine Learning Engineer', 'Deep Learning Engineer', 'NLP Engineer', 'Generative AI Engineer', 'MLOps Engineer'],
  Cybersecurity: ['Cybersecurity Analyst', 'SOC Analyst', 'Security Engineer', 'Penetration Tester', 'Security Architect'],
  'IT Support & Operations': ['IT Support Engineer', 'Technical Support Engineer', 'IT Operations Analyst', 'Helpdesk Engineer'],
  'Database & Storage': ['Database Administrator', 'SQL Developer', 'Database Engineer', 'Database Architect'],
  'Product Management': ['Product Manager', 'Technical Product Manager', 'Product Owner', 'Product Analyst'],
  'UI/UX & Design': ['UI Designer', 'UX Designer', 'Product Designer', 'UX Researcher'],
  'Quality Assurance & Testing': ['QA Engineer', 'Automation Tester', 'Manual Tester', 'SDET'],
  'IT Delivery & Project Management': ['IT Project Manager', 'Scrum Master', 'Delivery Manager', 'Technical Program Manager'],
  'Leadership & Executive': ['CTO', 'CIO', 'Engineering Manager', 'VP of Engineering', 'Director of Technology'],
  'Blockchain & Web3': ['Blockchain Engineer', 'Smart Contract Developer'],
  'Game Development': ['Game Developer', 'Gameplay Engineer'],
  'Embedded Systems & IoT': ['Embedded Engineer', 'IoT Developer'],
  'ERP & Enterprise Applications': ['ERP Consultant', 'SAP Developer'],
  'Technical Writing': ['Technical Writer', 'Developer Advocate']
};

for (const [name, children] of Object.entries(catalog)) {
  const id = slug(name);
  await db.collection('categories').doc(id).set({ name, slug: id, parentId: null, createdAt: new Date() }, { merge: true });
  for (const child of children) {
    const childId = slug(child);
    await db.collection('categories').doc(childId).set({ name: child, slug: childId, parentId: id, createdAt: new Date() }, { merge: true });
  }
}

const companies = [
  { id: 'northstar-labs', name: 'Northstar Labs', industry: 'Developer tools', size: '51–200', description: 'Developer tools for calmer, more thoughtful engineering teams.', locations: ['Bengaluru, India', 'Remote'] },
  { id: 'aster-cloud', name: 'Aster Cloud', industry: 'Cloud infrastructure', size: '201–500', description: 'Cloud infrastructure for teams that need reliability without the busywork.', locations: ['Hyderabad, India', 'Remote'] },
  { id: 'lattice-ai', name: 'Lattice AI', industry: 'Artificial intelligence', size: '51–200', description: 'Applied AI products designed around useful human experiences.', locations: ['Remote, India'] },
  { id: 'blue-peak-systems', name: 'Blue Peak Systems', industry: 'Cybersecurity', size: '1,001–5,000', description: 'Helping ambitious organizations protect the work that moves them forward.', locations: ['Pune, India'] },
  { id: 'orbit-data', name: 'Orbit Data', industry: 'Data & analytics', size: '201–500', description: 'Making complex data feel clear, useful, and ready to act on.', locations: ['Bengaluru, India'] },
  { id: 'fable-commerce', name: 'Fable Commerce', industry: 'E-commerce technology', size: '501–1,000', description: 'Thoughtful tools for modern digital commerce.', locations: ['Mumbai, India', 'Remote'] }
];
for (const company of companies) await db.collection('companies').doc(company.id).set({ ...company, recruiterId: 'seed-content', slug: company.id, verified: true, website: `https://${company.id}.example`, createdAt: new Date(), updatedAt: new Date() }, { merge: true });

const jobs = [
  ['Senior Product Engineer', 'northstar-labs', 'software-application-development', ['React', 'TypeScript', 'Node.js', 'PostgreSQL'], 2600000, 3800000, 'Bengaluru, India', 'HYBRID', 'Senior', 5, true],
  ['Frontend Engineer, Design Systems', 'fable-commerce', 'ui-ux-design', ['React', 'TypeScript', 'CSS', 'Accessibility'], 1800000, 2600000, 'Remote, India', 'REMOTE', 'Mid-Level', 3, true],
  ['Cloud Platform Engineer', 'aster-cloud', 'cloud-computing', ['AWS', 'Terraform', 'Kubernetes', 'Go'], 3000000, 4400000, 'Hyderabad, India', 'HYBRID', 'Senior', 5, false],
  ['Machine Learning Engineer', 'lattice-ai', 'artificial-intelligence-machine-learning', ['Python', 'PyTorch', 'LLMs', 'MLOps'], 2200000, 3400000, 'Remote, India', 'REMOTE', 'Mid-Level', 3, true],
  ['Security Operations Analyst', 'blue-peak-systems', 'cybersecurity', ['SIEM', 'Incident Response', 'Linux'], 900000, 1500000, 'Pune, India', 'ON_SITE', 'Entry Level', 1, false],
  ['Data Engineer', 'orbit-data', 'data-analytics', ['Python', 'Spark', 'SQL', 'Airflow'], 2000000, 3200000, 'Bengaluru, India', 'HYBRID', 'Mid-Level', 3, false],
  ['Backend Engineer, Payments', 'fable-commerce', 'software-application-development', ['Java', 'Spring Boot', 'Kafka', 'AWS'], 2800000, 4000000, 'Mumbai, India', 'HYBRID', 'Senior', 5, false],
  ['DevOps Engineer', 'northstar-labs', 'devops-platform-engineering', ['Kubernetes', 'CI/CD', 'Terraform', 'AWS'], 1900000, 2900000, 'Remote, India', 'REMOTE', 'Mid-Level', 3, false],
  ['Associate Software Engineer', 'aster-cloud', 'software-application-development', ['JavaScript', 'React', 'REST APIs'], 600000, 900000, 'Bengaluru, India', 'ON_SITE', 'Fresher', 0, false],
  ['Product Design Intern', 'lattice-ai', 'ui-ux-design', ['Figma', 'Prototyping', 'User Research'], 240000, 360000, 'Remote, India', 'REMOTE', 'Internship', 0, false]
];
for (const [i, [title, companyId, categoryId, skills, salaryMin, salaryMax, location, workMode, experienceLevel, experienceMin, featured]] of jobs.entries()) {
  const id = `sample-${slug(title)}-${i + 1}`;
  await db.collection('jobs').doc(id).set({ id, title, slug: id, companyId, companyName: companies.find(c => c.id === companyId).name, companySlug: companyId, categoryId, categoryName: catalog[Object.keys(catalog).find(name => slug(name) === categoryId)] ? Object.keys(catalog).find(name => slug(name) === categoryId) : 'Technology', recruiterId: 'seed-content', skills, salaryMin, salaryMax, location, workMode, employmentType: title.includes('Intern') ? 'INTERNSHIP' : 'FULL_TIME', experienceLevel, experienceMin, openings: 1, status: 'PUBLISHED', featured, description: `${companies.find(c => c.id === companyId).name} is looking for a thoughtful ${title} to help build dependable products for people doing ambitious work. You will partner with a small, collaborative team, make decisions with clear context, and have room to improve how we work. We value curiosity, good communication, and practical engineering judgment.`, responsibilities: ['Design and ship maintainable product improvements', 'Collaborate with design, product, and engineering peers', 'Share clear technical trade-offs and learn from feedback'], education: 'Relevant degree or equivalent practical experience', createdAt: new Date(Date.now() - i * 86400000), updatedAt: new Date() }, { merge: true });
}
console.log(`Seeded ${Object.keys(catalog).length} IT disciplines, ${companies.length} companies, and ${jobs.length} public jobs.`);
