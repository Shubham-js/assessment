import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/prisma/prisma.service';

describe('ATS Integration Tests', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let hrToken: string;
  let hrToken2: string; // different org — for RBAC test
  let candidateToken: string;
  let jobId: string;
  let closedJobId: string;
  let applicationId: string;

  const HR  = { email: 'e2e-hr@test.com',   password: 'Password123', role: 'HR', organization: 'E2E Test Corp' };
  const HR2 = { email: 'e2e-hr2@test.com',  password: 'Password123', role: 'HR', organization: 'Other Corp' };
  const CANDIDATE = { email: 'e2e-cand@test.com', password: 'Password123', role: 'CANDIDATE' };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    prisma = app.get(PrismaService);
    await app.init();

    await prisma.application.deleteMany({ where: { candidate: { email: CANDIDATE.email } } });
    await prisma.candidateProfile.deleteMany({ where: { user: { email: CANDIDATE.email } } });
    await prisma.jobAuditLog.deleteMany({ where: { job: { postedBy: { email: { in: [HR.email, HR2.email] } } } } });
    await prisma.job.deleteMany({ where: { postedBy: { email: { in: [HR.email, HR2.email] } } } });
    await prisma.user.deleteMany({ where: { email: { in: [HR.email, HR2.email, CANDIDATE.email] } } });
  });

  afterAll(async () => {
    await prisma.application.deleteMany({ where: { candidate: { email: CANDIDATE.email } } });
    await prisma.candidateProfile.deleteMany({ where: { user: { email: CANDIDATE.email } } });
    await prisma.jobAuditLog.deleteMany({ where: { job: { postedBy: { email: { in: [HR.email, HR2.email] } } } } });
    await prisma.job.deleteMany({ where: { postedBy: { email: { in: [HR.email, HR2.email] } } } });
    await prisma.user.deleteMany({ where: { email: { in: [HR.email, HR2.email, CANDIDATE.email] } } });
    await app.close();
  });

  // ── Auth ────────────────────────────────────────────────────────────────────
  describe('Auth — /api/auth', () => {
    it('POST /register — HR without organization returns 400', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/register')
        .send({ email: 'hr-noorg@test.com', password: 'Password123', role: 'HR' })
        .expect(400);
    });

    it('POST /register — HR user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register').send(HR).expect(201);
      expect(res.body.access_token).toBeDefined();
      expect(res.body.user.organization).toBe('E2E Test Corp');
      hrToken = res.body.access_token;
    });

    it('POST /register — HR user from a different org', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register').send(HR2).expect(201);
      hrToken2 = res.body.access_token;
    });

    it('POST /register — Candidate user', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/register').send(CANDIDATE).expect(201);
      candidateToken = res.body.access_token;
    });

    it('POST /register — duplicate email returns 409', async () => {
      await request(app.getHttpServer()).post('/api/auth/register').send(HR).expect(409);
    });

    it('POST /login — valid credentials returns organization', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/auth/login').send({ email: HR.email, password: HR.password }).expect(200);
      expect(res.body.user.organization).toBe('E2E Test Corp');
    });

    it('POST /login — wrong password returns 401', async () => {
      await request(app.getHttpServer())
        .post('/api/auth/login').send({ email: HR.email, password: 'wrong' }).expect(401);
    });
  });

  // ── Jobs ────────────────────────────────────────────────────────────────────
  describe('Jobs — /api/jobs', () => {
    it('GET / — public access (no token required)', async () => {
      const res = await request(app.getHttpServer()).get('/api/jobs').expect(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('POST / — HR can create an open job', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/jobs').set('Authorization', `Bearer ${hrToken}`)
        .send({
          title: 'E2E Test Engineer', description: 'Integration test job with enough text',
          department: 'ENGINEERING', minExperienceRequired: 2, status: 'OPEN',
          workplaceType: 'HYBRID', locations: ['Bengaluru'],
        }).expect(201);
      expect(res.body.organization).toBe('E2E Test Corp');
      jobId = res.body.id;
    });

    it('POST / — HR can create a CLOSED job', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/jobs').set('Authorization', `Bearer ${hrToken}`)
        .send({
          title: 'Closed E2E Job', description: 'This job is closed for testing purposes',
          department: 'PRODUCT', status: 'CLOSED',
        }).expect(201);
      closedJobId = res.body.id;
    });

    it('POST / — Candidate cannot create a job (403)', async () => {
      await request(app.getHttpServer())
        .post('/api/jobs').set('Authorization', `Bearer ${candidateToken}`)
        .send({ title: 'Bad Job', description: 'Should fail', department: 'PRODUCT' })
        .expect(403);
    });

    it('GET /:id — candidate sees MASKED HR email (no @ in postedBy.email)', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/jobs/${jobId}`)
        .set('Authorization', `Bearer ${candidateToken}`)
        .expect(200);
      expect(res.body.postedBy.email).not.toContain('@');
    });

    it('GET /:id — HR sees UNMASKED email', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/jobs/${jobId}`)
        .set('Authorization', `Bearer ${hrToken}`)
        .expect(200);
      expect(res.body.postedBy.email).toContain('@');
    });

    it('PUT /:id — HR from SAME org can update job and audit log is written', async () => {
      const res = await request(app.getHttpServer())
        .put(`/api/jobs/${jobId}`).set('Authorization', `Bearer ${hrToken}`)
        .send({ title: 'Updated E2E Engineer', status: 'OPEN' })
        .expect(200);
      expect(res.body.title).toBe('Updated E2E Engineer');

      const logs = await request(app.getHttpServer())
        .get(`/api/jobs/${jobId}/audit-log`).set('Authorization', `Bearer ${hrToken}`)
        .expect(200);
      expect(logs.body.length).toBeGreaterThan(0);
      expect(logs.body[0].editedFields.title).toBeDefined();
      expect(logs.body[0].editedFields.title.to).toBe('Updated E2E Engineer');
    });

    it('PUT /:id — HR from DIFFERENT org gets 403 (RBAC boundary)', async () => {
      await request(app.getHttpServer())
        .put(`/api/jobs/${jobId}`).set('Authorization', `Bearer ${hrToken2}`)
        .send({ title: 'Hijacked Title' })
        .expect(403);
    });
  });

  // ── Candidate Profile ───────────────────────────────────────────────────────
  describe('Candidate Profile — /api/candidate/profile', () => {
    it('GET /profile — returns null when none saved', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/candidate/profile').set('Authorization', `Bearer ${candidateToken}`).expect(200);
      expect(res.body.userId).toBeUndefined();
    });

    it('PUT /profile — creates profile with location fields', async () => {
      const res = await request(app.getHttpServer())
        .put('/api/candidate/profile').set('Authorization', `Bearer ${candidateToken}`)
        .send({
          fullName: 'Test Candidate', phone: '9876543210', yearsOfExperience: 2,
          location: 'Mumbai', currentCtc: '6 LPA', expectedCtc: '9 LPA', noticePeriod: '30 days',
          preferredLocation: 'Mumbai', openToWorkLocations: ['Bengaluru', 'Remote'],
        }).expect(200);
      expect(res.body.fullName).toBe('Test Candidate');
      expect(res.body.preferredLocation).toBe('Mumbai');
    });

    it('PUT /profile — HR cannot access candidate profile (403)', async () => {
      await request(app.getHttpServer())
        .put('/api/candidate/profile').set('Authorization', `Bearer ${hrToken}`)
        .send({ fullName: 'HR', phone: '111', yearsOfExperience: 5, location: 'NYC', currentCtc: '10 LPA', expectedCtc: '15 LPA', noticePeriod: 'Immediate' })
        .expect(403);
    });
  });

  // ── Applications ────────────────────────────────────────────────────────────
  describe('Applications — /api/applications', () => {
    const RESUME_URL = 'https://linkedin.com/in/testcandidate';

    it('POST / — Candidate can apply to an open job', async () => {
      const res = await request(app.getHttpServer())
        .post('/api/applications').set('Authorization', `Bearer ${candidateToken}`)
        .field('jobId', jobId).field('fullName', 'Test Candidate').field('phone', '9876543210')
        .field('yearsOfExperience', '2').field('location', 'Mumbai').field('currentCtc', '6 LPA')
        .field('expectedCtc', '9 LPA').field('noticePeriod', '30 days')
        .field('resumeUrl', RESUME_URL).field('openToRelocate', 'true')
        .expect(201);
      expect(res.body.openToRelocate).toBe(true);
      applicationId = res.body.id;
    });

    it('POST / — Application to a CLOSED job returns 400', async () => {
      await request(app.getHttpServer())
        .post('/api/applications').set('Authorization', `Bearer ${candidateToken}`)
        .field('jobId', closedJobId).field('fullName', 'Test Candidate').field('phone', '9876543210')
        .field('yearsOfExperience', '2').field('location', 'Mumbai').field('currentCtc', '6 LPA')
        .field('expectedCtc', '9 LPA').field('noticePeriod', '30 days').field('resumeUrl', RESUME_URL)
        .expect(400);
    });

    it('POST / — Duplicate application returns 409', async () => {
      await request(app.getHttpServer())
        .post('/api/applications').set('Authorization', `Bearer ${candidateToken}`)
        .field('jobId', jobId).field('fullName', 'Test Candidate').field('phone', '9876543210')
        .field('yearsOfExperience', '2').field('location', 'Mumbai').field('currentCtc', '6 LPA')
        .field('expectedCtc', '9 LPA').field('noticePeriod', '30 days').field('resumeUrl', RESUME_URL)
        .expect(409);
    });

    it('POST / — HR cannot apply (403)', async () => {
      await request(app.getHttpServer())
        .post('/api/applications').set('Authorization', `Bearer ${hrToken}`)
        .field('jobId', jobId).field('fullName', 'HR User').field('phone', '1234567890')
        .field('yearsOfExperience', '5').field('location', 'Delhi').field('currentCtc', '10 LPA')
        .field('expectedCtc', '15 LPA').field('noticePeriod', 'Immediate').field('resumeUrl', RESUME_URL)
        .expect(403);
    });

    it('GET / — HR can view all applications', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/applications').set('Authorization', `Bearer ${hrToken}`).expect(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    it('GET /my — Candidate views own applications', async () => {
      const res = await request(app.getHttpServer())
        .get('/api/applications/my').set('Authorization', `Bearer ${candidateToken}`).expect(200);
      expect(res.body.some((a: any) => a.id === applicationId)).toBe(true);
    });

    it('PATCH /:id/status — HR can update status', async () => {
      const res = await request(app.getHttpServer())
        .patch(`/api/applications/${applicationId}/status`).set('Authorization', `Bearer ${hrToken}`)
        .send({ status: 'INTERVIEWING' }).expect(200);
      expect(res.body.status).toBe('INTERVIEWING');
    });

    it('PATCH /:id/status — Candidate cannot update status (403)', async () => {
      await request(app.getHttpServer())
        .patch(`/api/applications/${applicationId}/status`).set('Authorization', `Bearer ${candidateToken}`)
        .send({ status: 'ACCEPTED' }).expect(403);
    });
  });
});
