export type NavSectionId =
  | 'home'
  | 'about'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'blog'
  | 'contact';

export type VisibilityStatus = 'public' | 'draft';

export interface NavItem {
  id: string;
  label: string;
  target: string;
  variant: 'link' | 'cta';
  order?: number;
  visibility?: VisibilityStatus;
}

export interface HeroStat {
  id: string;
  value: string;
  label: string;
  icon: 'briefcase' | 'servers' | 'graduation' | 'award';
  order?: number;
  visibility?: VisibilityStatus;
}

export interface HeroStackTile {
  id: string;
  label: string;
  iconKey:
    | 'aws'
    | 'docker'
    | 'kubernetes'
    | 'linux'
    | 'bash'
    | 'github'
    | 'grafana'
    | 'terraform';
  targetSkillCategory: string;
  showLabel?: boolean;
  order?: number;
  visibility?: VisibilityStatus;
}

export interface ExperienceItem {
  id: string;
  role: string;
  company: string;
  location: string;
  period: string;
  badgeText?: string;
  badgeTone?: 'emerald' | 'sky';
  highlights: string[];
  tags: string[];
  order?: number;
  visibility?: VisibilityStatus;
}

export interface EducationItem {
  id: string;
  degree: string;
  institution: string;
  period: string;
  detail: string;
  order?: number;
  visibility?: VisibilityStatus;
}

export interface CertificationItem {
  id: string;
  title: string;
  provider: string;
  focus: string;
}

export interface TrainingCourseItem {
  id: string;
  title: string;
  provider: string;
  certificateImage: string;
  certificateFileName: string;
  order?: number;
  visibility?: VisibilityStatus;
}

export type ProjectCategory = string;

export interface ProjectItem {
  id: string;
  title: string;
  category: string;
  summary: string;
  impact: string;
  image?: string;
  stack: string[];
  architectureHighlights: string[];
  deliverables: string[];
  repoUrl: string;
  order?: number;
  visibility?: VisibilityStatus;
}

export interface SkillCategory {
  id: string;
  title: string;
  group: string;
  skills: string[];
  order?: number;
  visibility?: VisibilityStatus;
}

export interface BlogPost {
  id: string;
  title: string;
  category: string;
  date: string;
  readTime: string;
  excerpt: string;
  mediaUrl: string;
  mediaType: 'none' | 'image' | 'video';
  views: number;
  likes: number;
  keyTakeaways: string[];
  content: string[];
  order?: number;
  visibility?: VisibilityStatus;
}

export interface BlogComment {
  id: string;
  postId: string;
  authorName: string;
  text: string;
  createdAt: string;
}

export interface SiteSettings {
  brandName: string;
  fullName: string;
  role: string;
  availability: string;
  location: string;
  phone: string;
  email: string;
  linkedin: string;
  linkedinHandle: string;
  github: string;
  githubHandle: string;
  resumePdfUrl: string;
  resumeFileName: string;
  heroPortraitUrl: string;
  heroGreeting: string;
  heroBio: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroResumeCta: string;
  aboutEyebrow: string;
  aboutTitle: string;
  aboutParagraphs: string[];
  aboutGoalTitle: string;
  aboutGoalText: string;
  aboutEducationTitle: string;
  aboutTrainingTitle: string;
  showEducationSection: boolean;
  showTrainingSection: boolean;
  experienceEyebrow: string;
  experienceTitle: string;
  projectsEyebrow: string;
  projectsTitle: string;
  projectsAllLabel: string;
  skillsEyebrow: string;
  skillsTitle: string;
  skillsSearchPlaceholder: string;
  skillsAllLabel: string;
  blogEyebrow: string;
  blogTitle: string;
  blogSubtitle: string;
  blogBackLabel: string;
  blogAllLabel: string;
  blogReadMoreLabel: string;
  contactEyebrow: string;
  contactTitle: string;
  contactSubtitle: string;
  contactSubmitLabel: string;
  footerResumeLabel: string;
  navHomeLabel: string;
  navAboutLabel: string;
  navExperienceLabel: string;
  navProjectsLabel: string;
  navSkillsLabel: string;
  navBlogLabel: string;
  navContactLabel: string;
}

export interface ContactMessageItem {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: 'unread' | 'read' | 'archived';
  createdAt?: string;
}

export interface PortfolioContent {
  settings: SiteSettings;
  navItems: NavItem[];
  heroStats: HeroStat[];
  heroStackTiles: HeroStackTile[];
  educationItems: EducationItem[];
  trainingCourses: TrainingCourseItem[];
  experiences: ExperienceItem[];
  projects: ProjectItem[];
  skillCategories: SkillCategory[];
  blogPosts: BlogPost[];
}

export const RESUME_PDF_URL = '/assets/aistudio/MD_Shagor_Islam_DevOps_Resume_2026_7db5d9fb.pdf';
export const HERO_PORTRAIT_URL = '/src/assets/images/hero_shagor_portrait_1796566784324.jpg';

export const PROFILE = {
  brandName: 'Shagor',
  fullName: 'MD. Shagor Islam',
  role: 'DevOps & Cloud Engineer',
  availability: 'Available for new opportunities',
  location: 'Mirpur, Dhaka, Bangladesh',
  phone: '+8801406-642156',
  email: 'shagor.cst@gmail.com',
  linkedin: 'https://www.linkedin.com/in/shagor-islam-cst/',
  linkedinHandle: 'linkedin.com/in/shagor-islam-cst/',
  github: 'https://github.com/shagor78',
  githubHandle: 'github.com/shagor78',
  heroBio:
    'With 2+ years of experience in DevOps & cloud engineering, Linux/Windows servers, virtualization (VMware ESXi, Proxmox, KVM), SQL/PostgreSQL, and hosting 50+ web & e-commerce applications.',
  aboutParagraphs: [
    'I am a passionate DevOps & Cloud Engineer with 2+ years of professional IT experience, currently working as an Assistant DevOps Engineer. My professional journey began in Network Engineering, where I developed a strong foundation in networking, routing, switching, and infrastructure management. Over time, I expanded my expertise into System Administration, working with Linux and Windows servers, virtualization, and production environments. Currently, I focus on DevOps practices and Cloud Infrastructure, helping build, automate, deploy, and maintain reliable, secure, and scalable systems.',
    'My expertise includes managing AWS and Azure cloud infrastructure, designing and automating CI/CD pipelines, containerization with Docker and Kubernetes, and Infrastructure as Code using Terraform. I also work with Linux server administration, infrastructure monitoring, troubleshooting, and performance optimization using tools like Prometheus and Grafana.',
    'I enjoy solving complex technical challenges, automating repetitive tasks, improving deployment workflows, and ensuring high availability of production systems. I am continuously expanding my knowledge of cloud computing, DevOps automation, and modern infrastructure technologies to build efficient and reliable IT solutions.',
  ],
  aboutGoal:
    'To build secure, scalable, automated, and highly available infrastructure that makes technology more reliable and business operations more efficient.',
  languages: [
    { name: 'Bangla', level: 'Native' },
    { name: 'English', level: 'Professional Working Proficiency' },
  ],
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  brandName: PROFILE.brandName,
  fullName: PROFILE.fullName,
  role: PROFILE.role,
  availability: PROFILE.availability,
  location: PROFILE.location,
  phone: PROFILE.phone,
  email: PROFILE.email,
  linkedin: PROFILE.linkedin,
  linkedinHandle: PROFILE.linkedinHandle,
  github: PROFILE.github,
  githubHandle: PROFILE.githubHandle,
  resumePdfUrl: RESUME_PDF_URL,
  resumeFileName: 'MD_Shagor_Islam_DevOps_Resume_2026.pdf',
  heroPortraitUrl: HERO_PORTRAIT_URL,
  heroGreeting: "Hi, I'm",
  heroBio: PROFILE.heroBio,
  heroPrimaryCta: 'View My Projects',
  heroSecondaryCta: 'Contact Me',
  heroResumeCta: 'View Resume',
  aboutEyebrow: 'About Me',
  aboutTitle: 'Reliable cloud, Linux, and network infrastructure engineered for uptime.',
  aboutParagraphs: [...PROFILE.aboutParagraphs],
  aboutGoalTitle: 'My Goal',
  aboutGoalText: PROFILE.aboutGoal,
  aboutEducationTitle: 'Education',
  aboutTrainingTitle: 'Training Courses',
  showEducationSection: true,
  showTrainingSection: true,
  experienceEyebrow: 'Work Experience & Training',
  experienceTitle:
    '2+ years across DevOps, System Administration, Network Operations & Certifications.',
  projectsEyebrow: 'Featured Infrastructure & DevOps Work',
  projectsTitle: 'Production architectures built for automation, scale, and resilience.',
  projectsAllLabel: 'All',
  skillsEyebrow: 'Technical Skills Matrix',
  skillsTitle: 'Full-stack DevOps, Cloud, Server, and Network tooling.',
  skillsSearchPlaceholder: 'Filter skills (e.g. Terraform, BGP)...',
  skillsAllLabel: 'All',
  blogEyebrow: 'Blog Post · Engineering Notes',
  blogTitle: 'Field notes on Terraform, Nginx SSL routing, and server observability.',
  blogSubtitle:
    'Architecture notes, short updates, and production playbooks from my work across AWS, Docker, Kubernetes, Linux/Windows servers, and MikroTik/Cisco networks.',
  blogBackLabel: 'Back to Portfolio',
  blogAllLabel: 'All',
  blogReadMoreLabel: 'Read Full Article',
  contactEyebrow: 'Get In Touch',
  contactTitle: 'Open to DevOps, Cloud Engineering, and Infrastructure roles.',
  contactSubtitle: 'Reach out directly by email or phone, or send an inquiry using the form.',
  contactSubmitLabel: 'Send Message',
  footerResumeLabel: 'Download Resume (PDF)',
  navHomeLabel: 'Home',
  navAboutLabel: 'About',
  navExperienceLabel: 'Experience',
  navProjectsLabel: 'Projects',
  navSkillsLabel: 'Skills',
  navBlogLabel: 'Blog Post',
  navContactLabel: 'Contact',
};

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: 'Home', target: '#home', variant: 'link', order: 0, visibility: 'public' },
  { id: 'about', label: 'About', target: '#about', variant: 'link', order: 1, visibility: 'public' },
  { id: 'experience', label: 'Experience', target: '#experience', variant: 'link', order: 2, visibility: 'public' },
  { id: 'projects', label: 'Projects', target: '#projects', variant: 'link', order: 3, visibility: 'public' },
  { id: 'skills', label: 'Skills', target: '#skills', variant: 'link', order: 4, visibility: 'public' },
  { id: 'contact', label: 'Contact', target: '#contact', variant: 'link', order: 5, visibility: 'public' },
  { id: 'blog', label: 'Blog Post', target: '#blog', variant: 'cta', order: 6, visibility: 'public' },
];

export const HERO_STATS: HeroStat[] = [
  {
    id: 'exp',
    value: '2+ Years',
    label: 'DevOps & Cloud Engineering',
    icon: 'briefcase',
    order: 0,
    visibility: 'public',
  },
  {
    id: 'servers',
    value: '50+ Apps',
    label: 'Web & E-Commerce Apps',
    icon: 'servers',
    order: 1,
    visibility: 'public',
  },
  {
    id: 'bsc',
    value: 'B.Sc. in CSE',
    label: 'Uttara University (April 2028 · Ongoing)',
    icon: 'graduation',
    order: 2,
    visibility: 'public',
  },
  {
    id: 'certs',
    value: 'CCNA, MTCNA',
    label: 'Atova · BongoDev DevOps',
    icon: 'award',
    order: 3,
    visibility: 'public',
  },
];

export const HERO_STACK_TILES: HeroStackTile[] = [
  { id: 'aws', label: 'aws', iconKey: 'aws', targetSkillCategory: 'Cloud & Infrastructure', showLabel: false, order: 0, visibility: 'public' },
  { id: 'docker', label: 'docker', iconKey: 'docker', targetSkillCategory: 'Containers & Orchestration', showLabel: true, order: 1, visibility: 'public' },
  { id: 'kubernetes', label: 'kubernetes', iconKey: 'kubernetes', targetSkillCategory: 'Containers & Orchestration', showLabel: false, order: 2, visibility: 'public' },
  { id: 'linux', label: 'linux', iconKey: 'linux', targetSkillCategory: 'Server & Virtualization', showLabel: false, order: 3, visibility: 'public' },
  { id: 'bash', label: 'bash', iconKey: 'bash', targetSkillCategory: 'CI/CD & Automation', showLabel: false, order: 4, visibility: 'public' },
  { id: 'github', label: 'github', iconKey: 'github', targetSkillCategory: 'CI/CD & Automation', showLabel: false, order: 5, visibility: 'public' },
  { id: 'grafana', label: 'Grafana', iconKey: 'grafana', targetSkillCategory: 'Observability & Monitoring', showLabel: true, order: 6, visibility: 'public' },
  { id: 'terraform', label: 'Terraform', iconKey: 'terraform', targetSkillCategory: 'IaC & Web Proxy Config', showLabel: true, order: 7, visibility: 'public' },
];

export const EXPERIENCES: ExperienceItem[] = [
  {
    id: 'icc-devops',
    role: 'ASST. DevOps Engineer',
    company: 'ICC Communication Ltd.',
    location: 'Mirpur, Dhaka, Bangladesh',
    period: 'Dec 2025 – Present',
    badgeText: 'Current Role',
    badgeTone: 'emerald',
    order: 0,
    visibility: 'public',
    tags: ['AWS', 'Azure', 'Terraform', 'Docker', 'Kubernetes', 'PostgreSQL / SQL', 'GitHub Actions', 'Jenkins', 'Grafana'],
    highlights: [
      'Built and maintained CI/CD pipelines using GitHub Actions and Jenkins, improving release consistency and reducing manual deployment effort.',
      'Used Git and GitHub for source code management, branching, version control, pull requests, and collaborative development workflows.',
      'Created and maintained .gitignore configurations to prevent sensitive files, environment variables, credentials, and unnecessary build files from being committed.',
      'Containerized applications using Docker and supported Kubernetes deployments using Deployment, Service, ConfigMap, Secret, and Ingress resources.',
      'Provisioned and managed cloud infrastructure across AWS and Microsoft Azure, using Terraform for infrastructure automation.',
      'Managed AWS resources including EC2, VPC components, S3, RDS (SQL / PostgreSQL), IAM roles, load balancers, and security groups, along with Azure cloud services.',
      'Configured Nginx reverse proxy, SSL certificates, domain routing, and hosted 50+ production web applications and e-commerce sites.',
      'Used Python and Bash scripting to automate repetitive system and deployment tasks, database backups, and server troubleshooting workflows.',
      'Used Prometheus and Grafana for infrastructure monitoring, dashboard creation, resource utilization tracking, and alert management.',
    ],
  },
  {
    id: 'icc-system',
    role: 'ASST. System Engineer',
    company: 'ICC Communication Ltd.',
    location: 'Mirpur, Dhaka, Bangladesh',
    period: 'Oct 2024 – Dec 2025',
    badgeText: '',
    badgeTone: 'sky',
    order: 1,
    visibility: 'public',
    tags: ['Ubuntu / CentOS / RHEL', 'Windows Server', 'VMware ESXi', 'Proxmox VE', 'KVM', 'Active Directory', 'PostgreSQL / SQL', 'Grafana & Nagios'],
    highlights: [
      'Manage and maintain 50+ production Linux and Windows servers alongside 50+ hosted web applications and e-commerce platforms ensuring maximum uptime.',
      'Configure Linux servers (Ubuntu, CentOS, Red Hat) and Windows Server environments.',
      'Deploy, configure, and manage Virtual Machines using VMware ESXi, Proxmox VE, and KVM hypervisors, including CPU, RAM, storage allocation, and VM networking.',
      'Administer SQL and PostgreSQL databases including migrations, performance tuning, and automated backup & recovery.',
      'Manage Active Directory, user accounts, DNS, DHCP, and Group Policies for smooth user operations.',
      'Monitor server health and infrastructure using Grafana and Nagios, applying preventive maintenance measures.',
      'Maintain system documentation, configuration records, and operational logs.',
      'Install and troubleshoot desktop/laptop operating systems, printers, and network devices.',
      'Installed and configured Asterisk-based VoIP servers on Ubuntu Linux.',
      "Contributed to enhancing ICC Communication's IT infrastructure reliability and security, reducing system downtime and improving overall efficiency.",
    ],
  },
  {
    id: 'exort-network',
    role: 'Asst. Network Engineer',
    company: 'Exort Online Ltd.',
    location: 'Banasree, Rampura, Dhaka',
    period: 'Jan 2024 – Sep 2024',
    badgeText: '',
    badgeTone: 'sky',
    order: 2,
    visibility: 'public',
    tags: ['MikroTik', 'Cisco', 'VLANs', 'OSPF / EIGRP / BGP', 'NAT', 'VLSM', 'Firewalls', 'VPN'],
    highlights: [
      'Configured and managed core network topologies including VLANs and Firewalls to ensure stable connectivity.',
      'Configuring and maintaining enterprise-grade MikroTik and Cisco switches and routers.',
      'Monitoring traffic, bandwidth, and reducing latency.',
      'Configure routing protocols: OSPF, EIGRP, BGP, and NAT.',
      'Setup, configure, and maintain CCTV/IP Camera Systems.',
      'Provide technical support to internal users and coordinate issue resolution.',
      'Executed strategic IP address planning using VLSM Subnetting, leading to more efficient IP allocation.',
      'Implemented Firewall rules, Network Security hardening, and basic VPN connectivity.',
      "Contributed to enhancing Exort Online's infrastructure reliability and security.",
    ],
  },
  {
    id: 'training-certifications',
    role: 'DevOps, Cloud & Network Training',
    company: 'BongoDev · Atova Technology',
    location: 'Dhaka, Bangladesh',
    period: 'Professional Certifications',
    badgeText: 'Certified',
    badgeTone: 'sky',
    order: 3,
    visibility: 'public',
    tags: ['DevOps & Cloud Engineer (BongoDev)', 'CCNA (Atova Technology)', 'MTCNA (Atova Technology)', 'AWS & Kubernetes', 'MikroTik & Cisco'],
    highlights: [
      'Completed intensive DevOps & Cloud Engineer program at BongoDev covering AWS cloud architecture, Docker, Kubernetes orchestration, Terraform IaC, and automated CI/CD pipelines.',
      'Earned CCNA (Cisco Certified Network Associate) training at Atova Technology focusing on enterprise switching, VLANs, OSPF/EIGRP/BGP routing, NAT, and network security.',
      'Completed MTCNA (MikroTik Certified Network Associate) training at Atova Technology covering RouterOS administration, bandwidth management, firewall filtering, and VPN tunnels.',
      'Applied hands-on lab expertise directly into production deployments at Exort Online Ltd. and ICC Communication Ltd.',
    ],
  },
];

export const EDUCATION: EducationItem[] = [
  {
    id: 'uttara-bsc',
    degree: 'Bachelor of Science (B.Sc.) in Computer Science & Engineering',
    institution: 'Uttara University | Dhaka, Bangladesh',
    period: 'Ongoing — Expected Graduation: April 2028',
    detail: 'Running undergraduate program focusing on distributed systems, databases, software engineering, and computer networks.',
    order: 0,
    visibility: 'public',
  },
  {
    id: 'borak-diploma',
    degree: 'Diploma in Computer Engineering',
    institution: 'Borak Polytechnic Institute | Dhaka, Bangladesh',
    period: 'Graduated 2024',
    detail: 'Completed with CGPA 3.71 / 4.00 with strong foundations in Linux administration, hardware, and networking.',
    order: 1,
    visibility: 'public',
  },
];

export const CERTIFICATIONS: CertificationItem[] = [
  {
    id: 'bongodev-devops',
    title: 'DevOps & Cloud Engineering',
    provider: 'BongoDev',
    focus: 'AWS, Docker, Kubernetes, Terraform, CI/CD Pipelines, Linux Automation',
  },
  {
    id: 'atova-ccna-mtcna',
    title: 'CCNA & MTCNA Networking',
    provider: 'Atova Technology',
    focus: 'Cisco & MikroTik Routing/Switching, VLANs, OSPF, BGP, Firewalls, VLSM',
  },
];

export const TRAINING_COURSES: TrainingCourseItem[] = [
  {
    id: 'course-devops-cloud',
    title: 'DevOps & Cloud Engineer',
    provider: 'BongoDev',
    certificateImage: '/certificates/devops-cloud-bongodev.svg',
    certificateFileName: 'MD_Shagor_Islam_DevOps_Cloud_Engineer_Certificate.svg',
    order: 0,
    visibility: 'public',
  },
  {
    id: 'course-ccna',
    title: 'CCNA (Routing & Switching)',
    provider: 'Atova Technology',
    certificateImage: '/certificates/ccna-atova.svg',
    certificateFileName: 'MD_Shagor_Islam_CCNA_Certificate.svg',
    order: 1,
    visibility: 'public',
  },
  {
    id: 'course-mtcna',
    title: 'MTCNA (MikroTik Certified)',
    provider: 'Atova Technology',
    certificateImage: '/certificates/mtcna-atova.svg',
    certificateFileName: 'MD_Shagor_Islam_MTCNA_Certificate.svg',
    order: 2,
    visibility: 'public',
  },
  {
    id: 'course-system-security',
    title: 'System Security',
    provider: 'Cisco Networking Academy',
    certificateImage: '/certificates/system-security-cisco.svg',
    certificateFileName: 'MD_Shagor_Islam_System_Security_Certificate.svg',
    order: 3,
    visibility: 'public',
  },
];

export const PROJECT_CATEGORIES: ProjectCategory[] = [
  'All',
  'Cloud & IaC',
  'CI/CD & Containers',
  'Observability & Servers',
  'Networking',
];

export const PROJECTS: ProjectItem[] = [
  {
    id: 'multi-cloud-terraform',
    title: 'Multi-Cloud AWS & Azure Terraform Infrastructure',
    category: 'Cloud & IaC',
    summary:
      'Modular Terraform architecture provisioning production VPC networks, EC2 auto-scaling groups, RDS (PostgreSQL/SQL), S3, IAM roles, ALB, Route 53, and Azure workloads.',
    impact: 'Standardized repeatable multi-environment provisioning with zero manual console drift',
    image: '/src/assets/images/project_cloud_terraform_1796566784144.jpg',
    stack: ['Terraform', 'AWS EC2 & VPC', 'RDS (PostgreSQL)', 'ALB & Auto Scaling', 'Route 53', 'Microsoft Azure'],
    architectureHighlights: [
      'Structured reusable Terraform modules with environment-scoped variables (dev, staging, prod) and remote state locking.',
      'Configured managed AWS RDS SQL & PostgreSQL instances, least-privilege IAM roles, security groups, and Application Load Balancers.',
      'Integrated CloudWatch metrics and alarms for automated scaling and infrastructure health visibility.',
    ],
    deliverables: [
      'Reusable VPC, Compute, and PostgreSQL/RDS Terraform Modules',
      'IAM Least-Privilege Policy & Security Group Matrix',
      'Automated Environment Provisioning Runbooks',
    ],
    repoUrl: 'https://github.com/shagor78',
    order: 0,
    visibility: 'public',
  },
  {
    id: 'cicd-kubernetes-platform',
    title: 'Automated CI/CD & Kubernetes Delivery Pipeline',
    category: 'CI/CD & Containers',
    summary:
      'End-to-end GitHub Actions & Jenkins pipelines containerizing services with Docker, pushing versioned artifacts, and deploying to Kubernetes behind Nginx SSL reverse proxies.',
    impact: 'Consistent, rollback-ready deployments with automated secret & branch hygiene',
    image: '/src/assets/images/project_kubernetes_cicd_1796566784997.jpg',
    stack: ['GitHub Actions', 'Jenkins', 'Docker', 'Kubernetes', 'Nginx & SSL', 'Bash'],
    architectureHighlights: [
      'Built automated build, test, container image tagging, and rollback pipelines in GitHub Actions and Jenkins.',
      'Authored Kubernetes Deployment, Service, ConfigMap, Secret, and Ingress manifests for production services.',
      'Configured Nginx reverse proxy termination, SSL certificates, domain routing, and strict .gitignore credential policies.',
    ],
    deliverables: [
      'GitHub Actions & Jenkins Pipeline Templates',
      'Multi-Stage Dockerfiles & Kubernetes Manifests',
      'Nginx SSL Termination & Reverse Proxy Configs',
    ],
    repoUrl: 'https://github.com/shagor78',
    order: 1,
    visibility: 'public',
  },
  {
    id: 'observability-monitoring-suite',
    title: '50+ Server Observability & Alerting Stack',
    category: 'Observability & Servers',
    summary:
      'Unified infrastructure monitoring across 50+ production Linux and Windows servers using Prometheus, Grafana, Nagios, and CloudWatch with Python & Bash automation.',
    impact: 'Proactive anomaly detection and reduced production downtime across hybrid nodes',
    image: '/src/assets/images/project_observability_grafana_1796566785603.jpg',
    stack: ['Prometheus', 'Grafana', 'Nagios', 'CloudWatch', 'Python', 'Bash'],
    architectureHighlights: [
      'Deployed Prometheus exporters and Grafana dashboards tracking CPU, RAM, disk I/O, network latency, and service uptime.',
      'Combined Nagios host/service checks with Python and Bash automation scripts for self-healing operations and log triage.',
      'Integrated RAID and iDRAC hardware health alerts alongside database and application metrics.',
    ],
    deliverables: [
      'Custom Grafana Infrastructure & SLA Dashboards',
      'Automated Alert Rules & Incident Triage Scripts',
      'RAID / iDRAC Hardware Health Monitoring Setup',
    ],
    repoUrl: 'https://github.com/shagor78',
    order: 2,
    visibility: 'public',
  },
  {
    id: 'proxmox-esxi-virtualization',
    title: 'VMware ESXi, Proxmox VE & KVM Virtualization Cluster',
    category: 'Observability & Servers',
    summary:
      'Enterprise hypervisor cluster running VMware ESXi, Proxmox VE, and KVM with Active Directory, DNS, DHCP, Group Policy, PostgreSQL/SQL nodes, and Asterisk VoIP servers.',
    impact: 'High-availability VM workloads and streamlined directory governance across 50+ servers',
    image: '',
    stack: ['VMware ESXi', 'Proxmox VE', 'KVM', 'Ubuntu / RHEL', 'Windows Server', 'Asterisk VoIP'],
    architectureHighlights: [
      'Provisioned and balanced CPU, RAM, storage pools, and virtual bridges across VMware ESXi, Proxmox VE, and KVM hosts.',
      'Administered Windows Active Directory, Group Policy Objects, DNS, and DHCP for centralized access control.',
      'Deployed and hardened Asterisk-based VoIP telephony servers and SQL/PostgreSQL instances with automated backups.',
    ],
    deliverables: [
      'VMware ESXi, Proxmox VE & KVM Resource Blueprint',
      'Active Directory, DNS, DHCP & GPO Security Baseline',
      'Asterisk VoIP Production Deployment & Backup Plan',
    ],
    repoUrl: 'https://github.com/shagor78',
    order: 3,
    visibility: 'public',
  },
  {
    id: 'isp-core-routing-topology',
    title: 'Enterprise MikroTik & Cisco Core Network Topology',
    category: 'Networking',
    summary:
      'Resilient ISP & enterprise core routing architecture implementing OSPF, EIGRP, BGP, NAT, VLAN segmentation, VLSM IP planning, firewall security, and VPN tunnels.',
    impact: 'Lowered network latency and maximized IP allocation efficiency with VLSM',
    image: '',
    stack: ['MikroTik', 'Cisco', 'OSPF / EIGRP / BGP', 'VLANs & NAT', 'VLSM', 'Firewall & VPN'],
    architectureHighlights: [
      'Designed strategic IP addressing plans using VLSM subnetting to eliminate address waste across departments.',
      'Configured dynamic routing protocols (OSPF, EIGRP, BGP) and NAT policies on enterprise MikroTik and Cisco hardware.',
      'Enforced VLAN isolation, firewall rulesets, VPN access, and bandwidth monitoring alongside IP camera infrastructure.',
    ],
    deliverables: [
      'VLSM Subnetting & VLAN Segmentation Plan',
      'OSPF / BGP / NAT Router Configuration Baseline',
      'Firewall & VPN Security Hardening Checklist',
    ],
    repoUrl: 'https://github.com/shagor78',
    order: 4,
    visibility: 'public',
  },
  {
    id: 'wordpress-hosting-automation',
    title: '50+ Web Application & E-Commerce Hosting Platform',
    category: 'CI/CD & Containers',
    summary:
      'Production hosting for 50+ web applications and e-commerce sites powered by Nginx/Apache, SQL/PostgreSQL databases, SSL automation, multisite governance, and backups.',
    impact: 'Zero-loss migrations and high-uptime hosting across 50+ web & e-commerce deployments',
    image: '',
    stack: ['Nginx / Apache', 'SQL & PostgreSQL', 'E-Commerce / WordPress', 'SSL / TLS', 'DB Migration', 'Backup & Restore'],
    architectureHighlights: [
      'Hosted and maintained 50+ production web applications and e-commerce stores behind optimized Nginx and Apache virtual hosts.',
      'Executed zero-downtime site and SQL/PostgreSQL/MySQL database migrations with automated SSL certificate provisioning.',
      'Established scheduled backup and restore pipelines to guarantee rapid disaster recovery.',
    ],
    deliverables: [
      'Nginx / Apache Hardened Virtual Host Templates',
      'Automated SQL & E-Commerce Site Migration Scripts',
      'Scheduled Backup & Disaster Recovery Runbook',
    ],
    repoUrl: 'https://github.com/shagor78',
    order: 5,
    visibility: 'public',
  },
];

export const SKILL_CATEGORIES: SkillCategory[] = [
  {
    id: 'cicd',
    title: 'CI/CD & Automation',
    group: 'CI/CD & Containers',
    order: 0,
    visibility: 'public',
    skills: [
      'GitHub Actions',
      'Jenkins',
      'GitLab CI',
      'Bash Scripting',
      'Python Scripting',
      'Release Automation',
      'Artifact Management',
      'Rollback Workflows',
    ],
  },
  {
    id: 'containers',
    title: 'Containers & Orchestration',
    group: 'CI/CD & Containers',
    order: 1,
    visibility: 'public',
    skills: [
      'Docker',
      'Docker Compose',
      'Kubernetes',
      'Deployments',
      'Services',
      'ConfigMaps',
      'Secrets',
      'Ingress',
    ],
  },
  {
    id: 'cloud',
    title: 'Cloud & Infrastructure',
    group: 'Cloud & IaC',
    order: 2,
    visibility: 'public',
    skills: [
      'AWS EC2',
      'VPC',
      'IAM',
      'S3',
      'RDS',
      'ALB',
      'Auto Scaling',
      'CloudWatch',
      'Route 53',
      'Microsoft Azure',
    ],
  },
  {
    id: 'iac',
    title: 'IaC & Web Proxy Config',
    group: 'Cloud & IaC',
    order: 3,
    visibility: 'public',
    skills: [
      'Terraform',
      'Remote State',
      'Reusable Modules',
      'Environment Variables',
      'Nginx Reverse Proxy',
      'SSL Certificates',
    ],
  },
  {
    id: 'databases',
    title: 'Databases & Data Management',
    group: 'Cloud & IaC',
    order: 4,
    visibility: 'public',
    skills: [
      'SQL',
      'PostgreSQL',
      'MySQL',
      'AWS RDS',
      'Database Migration',
      'Query Tuning',
      'Backup & Recovery',
    ],
  },
  {
    id: 'observability',
    title: 'Observability & Monitoring',
    group: 'Observability & Servers',
    order: 5,
    visibility: 'public',
    skills: [
      'Prometheus',
      'Grafana',
      'Nagios',
      'AWS CloudWatch',
      'Application Logs',
      'Metrics & Alerts',
      'Troubleshooting',
    ],
  },
  {
    id: 'server-admin',
    title: 'Server & Virtualization',
    group: 'Observability & Servers',
    order: 6,
    visibility: 'public',
    skills: [
      'Ubuntu Linux',
      'CentOS',
      'Red Hat (RHEL)',
      'Windows Server',
      'VMware ESXi',
      'Proxmox VE',
      'KVM',
      'Asterisk VoIP',
    ],
  },
  {
    id: 'identity-backup',
    title: 'Identity, Core & Backup',
    group: 'Observability & Servers',
    order: 7,
    visibility: 'public',
    skills: [
      'Active Directory',
      'DNS',
      'DHCP',
      'Group Policy',
      'RAID',
      'iDRAC',
      'Backup & Recovery',
      'High Availability',
    ],
  },
  {
    id: 'networking',
    title: 'Networking & Security',
    group: 'Networking & Web',
    order: 8,
    visibility: 'public',
    skills: [
      'MikroTik (MTCNA)',
      'Cisco (CCNA)',
      'VLANs',
      'OSPF',
      'EIGRP',
      'BGP',
      'NAT',
      'VLSM Subnetting',
      'Firewalls & VPN',
    ],
  },
  {
    id: 'wordpress',
    title: 'Web, E-Commerce & Hosting',
    group: 'Networking & Web',
    order: 9,
    visibility: 'public',
    skills: [
      '50+ Web & E-Commerce Sites',
      'WordPress & Multisite',
      'Website Migration',
      'Database Migration',
      'Nginx / Apache',
      'SSL Setup',
      'Backup & Restore',
    ],
  },
];

export const BLOG_POSTS: BlogPost[] = [
  {
    id: 'terraform-remote-state',
    title: 'Zero-Drift AWS Deployments with Terraform Remote State',
    category: 'Cloud Notes',
    date: 'February 2026',
    readTime: '4 min read',
    order: 0,
    visibility: 'public',
    mediaUrl: '',
    mediaType: 'none',
    views: 0,
    likes: 0,
    excerpt:
      'Quick engineering note from managing multi-environment VPC, ALB, and PostgreSQL RDS deployments: separating networking, compute, and database modules with remote state locking keeps staging and production cleanly aligned without manual console drift.',
    keyTakeaways: [
      'Store Terraform state remotely with locking to enable safe team collaboration.',
      'Parameterize instance sizing, CIDR blocks, and IAM policies per environment.',
      'Validate plans inside GitHub Actions pull requests before applying changes.',
    ],
    content: [
      'When managing AWS resources across EC2, VPCs, S3, PostgreSQL RDS, IAM roles, and Application Load Balancers, duplicating infrastructure files per environment quickly leads to drift and fragile manual edits.',
      'By decomposing infrastructure into composable modules—networking, compute/auto-scaling, and data stores—teams can promote identical topology definitions from staging to production while changing only environment variable files.',
      'Pairing remote state storage with automated CI/CD plan checks ensures every infrastructure change is peer-reviewed, auditable, and reproducible.',
    ],
  },
  {
    id: 'nginx-docker-ssl',
    title: 'Nginx Reverse Proxy & SSL Hygiene Across 50+ Production Apps',
    category: 'Deployment Tips',
    date: 'January 2026',
    readTime: '4 min read',
    order: 1,
    visibility: 'public',
    mediaUrl: '',
    mediaType: 'none',
    views: 0,
    likes: 0,
    excerpt:
      'Hosting 50+ web apps and e-commerce sites behind Docker and Nginx taught me three rules I never skip: automate TLS renewal, keep .env credentials strictly out of Git with .gitignore, and verify health checks before swapping upstream containers.',
    keyTakeaways: [
      'Terminate TLS cleanly at Nginx or Kubernetes Ingress with automated certificate renewal.',
      'Keep .env secrets and credentials out of Git repositories with strict .gitignore rules.',
      'Use health checks and rolling updates to eliminate downtime during container swaps.',
    ],
    content: [
      'Hosting 50+ web applications and e-commerce stores alongside Docker containers and Kubernetes Services requires a reliable edge layer that handles SSL termination, virtual host routing, and graceful upstream failover.',
      'Configuring Nginx reverse proxies with explicit proxy headers, strict TLS ciphers, and upstream health checks keeps web applications fast and secure while shielding internal container ports.',
      'Alongside Ingress rules, maintaining disciplined .gitignore policies and Kubernetes Secrets ensures credentials never leak into version control.',
    ],
  },
  {
    id: 'monitoring-50-servers',
    title: 'How I Track Health Across 50+ Linux, Windows & Proxmox Nodes',
    category: 'SysAdmin Journal',
    date: 'November 2025',
    readTime: '5 min read',
    order: 2,
    visibility: 'public',
    mediaUrl: '',
    mediaType: 'none',
    views: 0,
    likes: 0,
    excerpt:
      'Pairing Prometheus & Grafana time-series trends with Nagios host checks and iDRAC/RAID alerts lets us catch disk saturation and PostgreSQL latency spikes well before users notice.',
    keyTakeaways: [
      'Track CPU, memory, disk saturation, and PostgreSQL/SQL latency across Ubuntu, CentOS, RHEL, and Windows.',
      'Pair Grafana visual dashboards with actionable Nagios and CloudWatch alert thresholds.',
      'Automate repetitive log rotation and service diagnostics with Bash and Python scripts.',
    ],
    content: [
      'Operating 50+ production Linux and Windows servers across VMware ESXi, Proxmox VE, and KVM hypervisors demands visibility at both the hardware and application layers.',
      'Prometheus and Grafana excel at tracking resource utilization trends over time, while Nagios provides immediate host-level and port-level state checks across mixed environments.',
      'When combined with iDRAC/RAID hardware checks and targeted Python or Bash remediation scripts, engineering teams move from reactive firefighting to predictable uptime.',
    ],
  },
];

export const DEFAULT_PORTFOLIO_CONTENT: PortfolioContent = {
  settings: DEFAULT_SITE_SETTINGS,
  navItems: NAV_ITEMS,
  heroStats: HERO_STATS,
  heroStackTiles: HERO_STACK_TILES,
  educationItems: EDUCATION,
  trainingCourses: TRAINING_COURSES,
  experiences: EXPERIENCES,
  projects: PROJECTS,
  skillCategories: SKILL_CATEGORIES,
  blogPosts: BLOG_POSTS,
};
