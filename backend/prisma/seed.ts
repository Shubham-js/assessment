import { PrismaClient, Role, Department, WorkplaceType, JobStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

const DEMO_PASSWORD = 'Demo@12345';

const HR_ACCOUNTS = [
  { email: 'hr@example.com',       name: 'Priya Menon',   org: 'Skypoint Cloud' },
  { email: 'hr2@example.com',      name: 'Rahul Kapoor',  org: 'Skypoint Cloud' },
];

const CANDIDATE_ACCOUNTS = [
  { email: 'alice@dev.com',    fullName: 'Alice Sharma',    phone: '+91 98101 11001', yoe: 5,   loc: 'Bengaluru',  ctc: '14 LPA', ectc: '20 LPA', notice: '30 days',     skills: ['react', 'typescript', 'node.js', 'graphql', 'aws'],            pref: 'Bengaluru',  openTo: ['Mumbai', 'Remote'] },
  { email: 'bob@backend.com',  fullName: 'Bob Nair',        phone: '+91 98101 11002', yoe: 3,   loc: 'Mumbai',     ctc: '9 LPA',  ectc: '13 LPA', notice: '45 days',     skills: ['java', 'spring boot', 'postgresql', 'docker', 'kubernetes'],   pref: 'Mumbai',     openTo: ['Pune'] },
  { email: 'carol@ux.com',     fullName: 'Carol D\'Souza',  phone: '+91 98101 11003', yoe: 4,   loc: 'Pune',       ctc: '11 LPA', ectc: '16 LPA', notice: 'Immediate',   skills: ['figma', 'sketch', 'user research', 'prototyping', 'css'],      pref: 'Pune',       openTo: ['Bengaluru', 'Remote'] },
  { email: 'david@ml.com',     fullName: 'David Joshi',     phone: '+91 98101 11004', yoe: 6,   loc: 'Hyderabad',  ctc: '18 LPA', ectc: '26 LPA', notice: '60 days',     skills: ['python', 'tensorflow', 'pytorch', 'sql', 'spark'],             pref: 'Hyderabad',  openTo: ['Bengaluru'] },
  { email: 'eva@product.com',  fullName: 'Eva Pillai',      phone: '+91 98101 11005', yoe: 2,   loc: 'Chennai',    ctc: '7 LPA',  ectc: '11 LPA', notice: '30 days',     skills: ['jira', 'product roadmap', 'agile', 'figma', 'analytics'],     pref: 'Chennai',    openTo: ['Mumbai', 'Remote'] },
  { email: 'frank@devops.com', fullName: 'Frank Bose',      phone: '+91 98101 11006', yoe: 7,   loc: 'Bengaluru',  ctc: '22 LPA', ectc: '30 LPA', notice: '90 days',     skills: ['kubernetes', 'terraform', 'aws', 'ci/cd', 'helm'],             pref: 'Bengaluru',  openTo: ['Remote'] },
  { email: 'grace@fe.com',     fullName: 'Grace Iyer',      phone: '+91 98101 11007', yoe: 1,   loc: 'Mumbai',     ctc: '5 LPA',  ectc: '8 LPA',  notice: '15 days',     skills: ['react', 'javascript', 'html', 'css', 'tailwindcss'],           pref: 'Mumbai',     openTo: ['Pune', 'Bengaluru'] },
  { email: 'henry@pm.com',     fullName: 'Henry Verma',     phone: '+91 98101 11008', yoe: 4,   loc: 'Delhi NCR',  ctc: '13 LPA', ectc: '19 LPA', notice: '30 days',     skills: ['product strategy', 'sql', 'jira', 'stakeholder management'],   pref: 'Delhi NCR',  openTo: ['Mumbai', 'Remote'] },
  { email: 'irene@data.com',   fullName: 'Irene Khanna',    phone: '+91 98101 11009', yoe: 3,   loc: 'Pune',       ctc: '10 LPA', ectc: '15 LPA', notice: '30 days',     skills: ['sql', 'python', 'tableau', 'power bi', 'excel'],               pref: 'Pune',       openTo: ['Mumbai', 'Hyderabad'] },
  { email: 'jay@fullstack.com',fullName: 'Jay Mehta',       phone: '+91 98101 11010', yoe: 5,   loc: 'Bengaluru',  ctc: '16 LPA', ectc: '22 LPA', notice: '30 days',     skills: ['react', 'node.js', 'mongodb', 'docker', 'typescript'],         pref: 'Bengaluru',  openTo: ['Remote', 'Hyderabad'] },
];

const JOBS_DATA = [
  { title: 'Senior Frontend Developer',   dept: Department.ENGINEERING, wt: WorkplaceType.HYBRID,  locs: ['Bengaluru'],          minExp: 5,  status: JobStatus.OPEN   },
  { title: 'Backend Engineer',            dept: Department.ENGINEERING, wt: WorkplaceType.OFFICE,  locs: ['Mumbai'],             minExp: 3,  status: JobStatus.OPEN   },
  { title: 'UX/UI Designer',              dept: Department.DESIGN,      wt: WorkplaceType.HYBRID,  locs: ['Pune'],               minExp: 2,  status: JobStatus.OPEN   },
  { title: 'Machine Learning Engineer',   dept: Department.ENGINEERING, wt: WorkplaceType.REMOTE,  locs: [],                     minExp: 4,  status: JobStatus.OPEN   },
  { title: 'Junior Product Manager',      dept: Department.PRODUCT,     wt: WorkplaceType.HYBRID,  locs: ['Chennai'],            minExp: 1,  status: JobStatus.OPEN   },
  { title: 'DevOps Engineer',             dept: Department.OTHER,       wt: WorkplaceType.OFFICE,  locs: ['Hyderabad'],          minExp: 4,  status: JobStatus.CLOSED },
  { title: 'Full Stack Developer',        dept: Department.ENGINEERING, wt: WorkplaceType.REMOTE,  locs: [],                     minExp: 3,  status: JobStatus.OPEN   },
  { title: 'Product Manager',             dept: Department.PRODUCT,     wt: WorkplaceType.HYBRID,  locs: ['Delhi NCR'],          minExp: 3,  status: JobStatus.OPEN   },
  { title: 'Data Analyst',               dept: Department.ENGINEERING, wt: WorkplaceType.OFFICE,  locs: ['Pune'],               minExp: 2,  status: JobStatus.OPEN   },
  { title: 'Marketing Manager',           dept: Department.MARKETING,   wt: WorkplaceType.HYBRID,  locs: ['Mumbai'],             minExp: 4,  status: JobStatus.CLOSED },
];

async function main() {
  const hash = await bcrypt.hash(DEMO_PASSWORD, 10);
  const candidateHash = hash;

  // ── HR Accounts ────────────────────────────────────────────────────────────
  const hrUsers: { id: string; email: string }[] = [];
  for (const hr of HR_ACCOUNTS) {
    const u = await prisma.user.upsert({
      where:  { email: hr.email },
      update: { organization: hr.org },
      create: { email: hr.email, passwordHash: hash, role: Role.HR, organization: hr.org },
    });
    hrUsers.push({ id: u.id, email: u.email });
  }
  const primaryHr = hrUsers[0];

  // ── Candidate Accounts + Profiles ─────────────────────────────────────────
  const candidateIds: string[] = [];
  for (const c of CANDIDATE_ACCOUNTS) {
    const u = await prisma.user.upsert({
      where:  { email: c.email },
      update: {},
      create: { email: c.email, passwordHash: candidateHash, role: Role.CANDIDATE },
    });
    await prisma.candidateProfile.upsert({
      where:  { userId: u.id },
      update: {},
      create: {
        userId:              u.id,
        fullName:            c.fullName,
        phone:               c.phone,
        yearsOfExperience:   c.yoe,
        location:            c.loc,
        currentCtc:          c.ctc,
        expectedCtc:         c.ectc,
        noticePeriod:        c.notice,
        skills:              c.skills,
        preferredLocation:   c.pref,
        openToWorkLocations: c.openTo,
      },
    });
    candidateIds.push(u.id);
  }

  // ── Jobs ──────────────────────────────────────────────────────────────────
  const existingJobCount = await prisma.job.count({ where: { postedById: primaryHr.id } });
  const jobIds: string[] = [];

  if (existingJobCount === 0) {
    const DESCRIPTIONS: Record<string, string> = {
      'Senior Frontend Developer':  'Build scalable, performant UIs with React and TypeScript. Work closely with product and design teams to deliver world-class user experiences.',
      'Backend Engineer':           'Design and build APIs and microservices using Node.js and PostgreSQL. Own system design decisions for our core platform.',
      'UX/UI Designer':             'Create intuitive user experiences and contribute to our design system. Proficiency in Figma, prototyping, and user research required.',
      'Machine Learning Engineer':  'Develop and deploy ML models at scale. Experience with Python, TensorFlow/PyTorch, and MLOps pipelines is essential.',
      'Junior Product Manager':     'Drive product strategy for a core feature area. Work cross-functionally with engineering, design, and customer success.',
      'DevOps Engineer':            'Own CI/CD pipelines, Kubernetes clusters, and AWS infrastructure. Terraform experience is a strong plus.',
      'Full Stack Developer':       'Work across the stack with React and Node.js. You will own features end-to-end from DB schema to production.',
      'Product Manager':            'Set the roadmap and OKRs for our key product pillars. Strong analytical skills and stakeholder management experience required.',
      'Data Analyst':               'Turn raw data into insights using SQL, Python, and Tableau. Partner with business teams to influence decisions.',
      'Marketing Manager':          'Lead digital and content marketing campaigns. Drive brand awareness and qualified pipeline for the sales team.',
    };

    for (const j of JOBS_DATA) {
      const created = await prisma.job.create({
        data: {
          title:                j.title,
          description:          DESCRIPTIONS[j.title] ?? `${j.title} at Skypoint Cloud.`,
          department:           j.dept,
          organization:         'Skypoint Cloud',
          workplaceType:        j.wt,
          locations:            j.locs,
          minExperienceRequired: j.minExp,
          status:               j.status,
          postedById:           primaryHr.id,
        },
      });
      jobIds.push(created.id);
    }
  } else {
    const jobs = await prisma.job.findMany({ where: { postedById: primaryHr.id }, select: { id: true } });
    jobs.forEach((j) => jobIds.push(j.id));
  }

  // ── Auto-apply candidates to open jobs (deterministic, 5-7 per job) ────────
  const openJobIds = jobIds.slice(0, 8).filter((_, i) => JOBS_DATA[i]?.status === JobStatus.OPEN);
  let appCount = 0;
  for (let ji = 0; ji < openJobIds.length; ji++) {
    const jobId = openJobIds[ji];
    // Pick 5-7 candidates per job using a deterministic offset
    for (let ci = 0; ci < 6; ci++) {
      const candidateId = candidateIds[(ji + ci) % candidateIds.length];
      const candidateInfo = CANDIDATE_ACCOUNTS[(ji + ci) % CANDIDATE_ACCOUNTS.length];
      const existing = await prisma.application.findUnique({
        where: { jobId_candidateId: { jobId, candidateId } },
      });
      if (!existing) {
        await prisma.application.create({
          data: {
            jobId,
            candidateId,
            fullName:           candidateInfo.fullName,
            phone:              candidateInfo.phone,
            yearsOfExperience:  candidateInfo.yoe,
            location:           candidateInfo.loc,
            currentCtc:         candidateInfo.ctc,
            expectedCtc:        candidateInfo.ectc,
            noticePeriod:       candidateInfo.notice,
            skills:             candidateInfo.skills,
            status:             ['APPLIED', 'INTERVIEWING', 'ACCEPTED', 'REJECTED'][appCount % 4] as any,
          },
        });
        appCount++;
      }
    }
  }

  // ── Write test-credentials.json to project root ───────────────────────────
  const credentials = {
    hr_accounts: HR_ACCOUNTS.map((h) => ({
      email:        h.email,
      password:     DEMO_PASSWORD,
      role:         'HR',
      organization: h.org,
    })),
    candidate_accounts: CANDIDATE_ACCOUNTS.map((c) => ({
      email:    c.email,
      password: DEMO_PASSWORD,
      role:     'CANDIDATE',
      name:     c.fullName,
    })),
  };

  const credPath = path.join(__dirname, '..', '..', 'test-credentials.json');
  fs.writeFileSync(credPath, JSON.stringify(credentials, null, 2));

  console.log(`Seed complete — ${HR_ACCOUNTS.length} HR, ${CANDIDATE_ACCOUNTS.length} candidates, ${jobIds.length} jobs, ${appCount} applications`);
  console.log(`Credentials written → ${credPath}`);
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(async () => { await prisma.$disconnect(); });
