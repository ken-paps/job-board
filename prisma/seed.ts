import {
  PrismaClient,
  Role,
  WorkMode,
  JobType,
  JobStatus,
  ApplicationStage,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding database...");

  const passwordHash = await bcrypt.hash("Password123!", 10);

  // 1. Demo Users
  const admin = await prisma.user.upsert({
    where: { email: "admin@demo.com" },
    update: {},
    create: {
      name: "Amara Okafor",
      email: "admin@demo.com",
      passwordHash,
      role: Role.ADMIN,
      headline: "Platform Administrator",
      bio: "Oversees platform operations, compliance, and employer verification.",
    },
  });

  const employer = await prisma.user.upsert({
    where: { email: "employer@demo.com" },
    update: {},
    create: {
      name: "David Kamau",
      email: "employer@demo.com",
      passwordHash,
      role: Role.EMPLOYER,
      companyName: "Savannah PayTech",
      headline: "Head of Talent Acquisition at Savannah PayTech",
      bio: "Building high-impact engineering and product teams across East Africa and remote hubs.",
    },
  });

  const employer2 = await prisma.user.upsert({
    where: { email: "talent@cloudridge.io" },
    update: {},
    create: {
      name: "Elena Rostova",
      email: "talent@cloudridge.io",
      passwordHash,
      role: Role.EMPLOYER,
      companyName: "CloudRidge Systems",
      headline: "VP of People Operations",
      bio: "Distributed cloud infrastructure team hiring globally.",
    },
  });

  const candidate = await prisma.user.upsert({
    where: { email: "candidate@demo.com" },
    update: {},
    create: {
      name: "Wanjiku Mwangi",
      email: "candidate@demo.com",
      passwordHash,
      role: Role.CANDIDATE,
      headline: "Senior Full-Stack Engineer (TypeScript, Next.js, Node.js)",
      bio: "6+ years building fintech APIs, responsive web apps, and scalable PostgreSQL/MySQL backends.",
      resumeUrl: "https://example.com/resumes/wanjiku-mwangi-cv.pdf",
    },
  });

  const candidate2 = await prisma.user.upsert({
    where: { email: "brian.otieno@demo.com" },
    update: {},
    create: {
      name: "Brian Otieno",
      email: "brian.otieno@demo.com",
      passwordHash,
      role: Role.CANDIDATE,
      headline: "Product Designer & Design Systems Lead",
      bio: "Crafting accessible B2B SaaS interfaces and Figma component libraries.",
      resumeUrl: "https://example.com/resumes/brian-otieno-portfolio.pdf",
    },
  });

  const candidate3 = await prisma.user.upsert({
    where: { email: "nadia.hassan@demo.com" },
    update: {},
    create: {
      name: "Nadia Hassan",
      email: "nadia.hassan@demo.com",
      passwordHash,
      role: Role.CANDIDATE,
      headline: "DevOps & Site Reliability Engineer",
      bio: "Kubernetes, Terraform, AWS, and automated CI/CD observability pipelines.",
      resumeUrl: "https://example.com/resumes/nadia-hassan-sre.pdf",
    },
  });

  const candidate4 = await prisma.user.upsert({
    where: { email: "samuel.kiptoo@demo.com" },
    update: {},
    create: {
      name: "Samuel Kiptoo",
      email: "samuel.kiptoo@demo.com",
      passwordHash,
      role: Role.CANDIDATE,
      headline: "Data Analyst & BI Engineer",
      bio: "SQL, dbt, Python, and executive revenue analytics.",
      resumeUrl: "https://example.com/resumes/samuel-kiptoo-cv.pdf",
    },
  });

  // Clear existing jobs/applications for idempotent re-seeding of demo listings
  await prisma.application.deleteMany({});
  await prisma.job.deleteMany({});

  // 2. Diverse Job Listings
  const jobsData = [
    {
      employerId: employer.id,
      title: "Senior Full-Stack Engineer (Next.js & TypeScript)",
      companyName: "Savannah PayTech",
      location: "Nairobi, Kenya",
      workMode: WorkMode.HYBRID,
      jobType: JobType.FULL_TIME,
      salaryMin: 280000,
      salaryMax: 420000,
      currency: "KES",
      status: JobStatus.OPEN,
      description:
        "Join Savannah PayTech's core payments platform team to architect merchant dashboards, real-time settlement workflows, and high-throughput APIs.\n\nYou will collaborate closely with product managers, mobile engineers, and compliance leads to ship reliable financial tools used by thousands of businesses.",
      requirements:
        "- 4+ years of production experience with TypeScript, React, and Next.js (App Router)\n- Strong relational database modeling skills with MySQL or PostgreSQL and Prisma ORM\n- Experience designing secure REST APIs, authentication flows, and automated tests\n- Familiarity with payment gateways or fintech compliance is a strong plus",
    },
    {
      employerId: employer.id,
      title: "Product Designer — Design Systems",
      companyName: "Savannah PayTech",
      location: "Nairobi, Kenya",
      workMode: WorkMode.HYBRID,
      jobType: JobType.FULL_TIME,
      salaryMin: 200000,
      salaryMax: 300000,
      currency: "KES",
      status: JobStatus.OPEN,
      description:
        "Own the visual language and component architecture across our merchant portal and internal operations tools.\n\nYou will partner with frontend engineers to maintain WCAG-accessible tokens in Figma and Tailwind CSS.",
      requirements:
        "- 3+ years designing B2B SaaS or fintech web applications\n- Deep expertise in Figma variables, auto-layout, and design system governance\n- Strong portfolio demonstrating end-to-end user research and prototyping",
    },
    {
      employerId: employer.id,
      title: "Backend Infrastructure & SRE Lead",
      companyName: "Savannah PayTech",
      location: "Remote (East Africa)",
      workMode: WorkMode.REMOTE,
      jobType: JobType.FULL_TIME,
      salaryMin: 350000,
      salaryMax: 500000,
      currency: "KES",
      status: JobStatus.OPEN,
      description:
        "Lead reliability, observability, and cloud infrastructure automation for our multi-region payment processing services.",
      requirements:
        "- 5+ years in SRE, DevOps, or backend infrastructure engineering\n- Hands-on experience with AWS, Terraform, Docker, and Kubernetes\n- Proven track record managing high-availability MySQL clusters and zero-downtime deployments",
    },
    {
      employerId: employer2.id,
      title: "Staff Platform Engineer (Distributed Systems)",
      companyName: "CloudRidge Systems",
      location: "Remote (Global)",
      workMode: WorkMode.REMOTE,
      jobType: JobType.FULL_TIME,
      salaryMin: 120000,
      salaryMax: 165000,
      currency: "USD",
      status: JobStatus.OPEN,
      description:
        "Architect multi-tenant control planes and developer tooling for CloudRidge's global edge compute network.",
      requirements:
        "- 7+ years building distributed backend systems in Go, Rust, or TypeScript/Node.js\n- Experience with event-driven architectures, observability, and API gateway design\n- Strong written communication skills in a remote-first engineering culture",
    },
    {
      employerId: employer2.id,
      title: "Frontend Engineer — Developer Console",
      companyName: "CloudRidge Systems",
      location: "London, UK",
      workMode: WorkMode.HYBRID,
      jobType: JobType.FULL_TIME,
      salaryMin: 75000,
      salaryMax: 98000,
      currency: "USD",
      status: JobStatus.OPEN,
      description:
        "Build fast, keyboard-first observability dashboards, log explorers, and billing interfaces for cloud developers.",
      requirements:
        "- 3+ years with React, TypeScript, and modern CSS/Tailwind\n- Experience optimizing data-heavy tables, charts, and streaming logs\n- Eye for typography, dark mode polish, and micro-interactions",
    },
    {
      employerId: employer.id,
      title: "Data & Analytics Engineering Intern",
      companyName: "Savannah PayTech",
      location: "Westlands, Nairobi",
      workMode: WorkMode.ONSITE,
      jobType: JobType.INTERNSHIP,
      salaryMin: 45000,
      salaryMax: 65000,
      currency: "KES",
      status: JobStatus.OPEN,
      description:
        "A 6-month paid internship working alongside our data engineering team to build clean SQL models, cohort dashboards, and merchant health metrics.",
      requirements:
        "- Final-year student or recent graduate in Computer Science, Statistics, or related field\n- Solid SQL fundamentals and familiarity with Python or TypeScript\n- Eagerness to learn dbt, data warehousing, and product analytics",
    },
    {
      employerId: employer.id,
      title: "Technical Recruiter (Contract)",
      companyName: "Savannah PayTech",
      location: "Nairobi, Kenya",
      workMode: WorkMode.REMOTE,
      jobType: JobType.CONTRACT,
      salaryMin: 140000,
      salaryMax: 190000,
      currency: "KES",
      status: JobStatus.OPEN,
      description:
        "Partner with engineering hiring managers over a 6-month contract to source, screen, and close senior technical talent.",
      requirements:
        "- 3+ years recruiting software engineers, product managers, or designers\n- Structured interviewing and ATS pipeline management experience\n- Excellent candidate communication and stakeholder alignment",
    },
    {
      employerId: employer.id,
      title: "QA Automation Specialist (Part-Time)",
      companyName: "Savannah PayTech",
      location: "Nairobi, Kenya",
      workMode: WorkMode.HYBRID,
      jobType: JobType.PART_TIME,
      salaryMin: 95000,
      salaryMax: 130000,
      currency: "KES",
      status: JobStatus.DRAFT,
      description:
        "Build end-to-end Playwright test suites covering checkout, onboarding, and ATS workflows.",
      requirements:
        "- 2+ years with Playwright or Cypress\n- Strong TypeScript skills and CI integration experience",
    },
  ];

  const createdJobs = [];
  for (const job of jobsData) {
    createdJobs.push(await prisma.job.create({ data: job }));
  }

  // 3. Sample Applications across all ATS stages
  const [fullStackJob, designerJob, sreJob, staffJob, , internJob] = createdJobs;

  await prisma.application.createMany({
    data: [
      {
        jobId: fullStackJob.id,
        candidateId: candidate.id,
        coverLetter:
          "Hi Savannah PayTech team — I have 6 years of experience building Next.js and MySQL fintech applications in Nairobi and would love to contribute to your merchant platform.",
        resumeUrl: candidate.resumeUrl!,
        stage: ApplicationStage.SHORTLISTED,
        notes: "Strong Next.js + Prisma background. Schedule technical system design round.",
      },
      {
        jobId: fullStackJob.id,
        candidateId: candidate2.id,
        coverLetter:
          "Excited about the Senior Full-Stack role; I also bring deep design systems expertise.",
        resumeUrl: candidate2.resumeUrl!,
        stage: ApplicationStage.REVIEWING,
        notes: "Good UI portfolio; verify backend MySQL depth during screening.",
      },
      {
        jobId: fullStackJob.id,
        candidateId: candidate3.id,
        coverLetter:
          "Applying with strong TypeScript and cloud infrastructure background.",
        resumeUrl: candidate3.resumeUrl!,
        stage: ApplicationStage.APPLIED,
        notes: null,
      },
      {
        jobId: fullStackJob.id,
        candidateId: candidate4.id,
        coverLetter:
          "Transitioning from analytics engineering into full-stack TypeScript.",
        resumeUrl: candidate4.resumeUrl!,
        stage: ApplicationStage.REJECTED,
        notes: "Strong SQL skills, but role requires 4+ years of production Next.js.",
      },
      {
        jobId: designerJob.id,
        candidateId: candidate2.id,
        coverLetter:
          "I led the design system migration at my previous B2B SaaS company and would love to bring that rigor to Savannah PayTech.",
        resumeUrl: candidate2.resumeUrl!,
        stage: ApplicationStage.INTERVIEW,
        notes: "Portfolio walkthrough scheduled for Thursday at 10:00 AM EAT.",
      },
      {
        jobId: sreJob.id,
        candidateId: candidate3.id,
        coverLetter:
          "Managed multi-region Kubernetes & MySQL clusters with 99.99% uptime SLA.",
        resumeUrl: candidate3.resumeUrl!,
        stage: ApplicationStage.HIRED,
        notes: "Offer accepted! Start date confirmed for next month.",
      },
      {
        jobId: staffJob.id,
        candidateId: candidate.id,
        coverLetter:
          "Interested in CloudRidge's distributed control plane engineering team.",
        resumeUrl: candidate.resumeUrl!,
        stage: ApplicationStage.APPLIED,
        notes: null,
      },
      {
        jobId: internJob.id,
        candidateId: candidate4.id,
        coverLetter:
          "Looking forward to applying my SQL and Python skills to merchant analytics.",
        resumeUrl: candidate4.resumeUrl!,
        stage: ApplicationStage.REVIEWING,
        notes: "Great SQL assessment score.",
      },
    ],
  });

  console.log("Seed complete:", {
    users: [admin.email, employer.email, employer2.email, candidate.email],
    jobsCount: createdJobs.length,
  });
}

main()
  .catch((e) => {
    console.error("Seed failed:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
