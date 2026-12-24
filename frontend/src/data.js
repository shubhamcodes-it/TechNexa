import {
  addDoc, arrayUnion, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy,
  query, serverTimestamp, setDoc, updateDoc, where, writeBatch
} from 'firebase/firestore';
import { db } from './firebase';

const col = name => collection(db, name);
const byId = (snap, extra = {}) => ({ id: snap.id, ...snap.data(), ...extra });
const ordered = (rows, key = 'createdAt') => rows.sort((a, b) => (b[key]?.toMillis?.() || new Date(b[key] || 0).getTime()) - (a[key]?.toMillis?.() || new Date(a[key] || 0).getTime()));
let publicJobsCache = null;
let publicJobsCachedAt = 0;
let publicJobsRequest = null;
let categoriesCache = null;
let companiesCache = null;
export const readDoc = async (name, id) => { const snap = await getDoc(doc(db, name, id)); return snap.exists() ? byId(snap) : null; };

export async function listCategories() {
  if (categoriesCache) return categoriesCache;
  const snap = await getDocs(query(col('categories'), orderBy('name')));
  categoriesCache = snap.docs.map(s => byId(s));
  return categoriesCache;
}
export async function listJobs(filters = {}) {
  if (!publicJobsCache || Date.now() - publicJobsCachedAt > 20000) {
    publicJobsCache = null;
    if (!publicJobsRequest) publicJobsRequest = getDocs(query(col('jobs'), where('status', '==', 'PUBLISHED'), orderBy('createdAt', 'desc'), limit(500))).then(snap => {
      publicJobsCache = snap.docs.map(s => byId(s)); publicJobsCachedAt = Date.now(); return publicJobsCache;
    }).finally(() => { publicJobsRequest = null; });
  }
  const jobsInCache = publicJobsCache || await publicJobsRequest;
  let jobs = [...jobsInCache];
  const text = `${filters.q || ''}`.trim().toLowerCase();
  if (text) jobs = jobs.filter(j => [j.title, j.description, j.location, j.companyName, ...(j.skills || [])].join(' ').toLowerCase().includes(text));
  if (filters.category) jobs = jobs.filter(j => j.categoryId === filters.category || j.categoryName === filters.category);
  if (filters.company) jobs = jobs.filter(j => (j.companyName || '').toLowerCase().includes(filters.company.toLowerCase()));
  if (filters.location) jobs = jobs.filter(j => (j.location || '').toLowerCase().includes(filters.location.toLowerCase()));
  if (filters.experience) jobs = jobs.filter(j => (j.experienceLevel || '').toLowerCase() === filters.experience.toLowerCase());
  if (filters.workMode) jobs = jobs.filter(j => j.workMode === filters.workMode);
  if (filters.type) jobs = jobs.filter(j => j.employmentType === filters.type);
  if (filters.skill) jobs = jobs.filter(j => (j.skills || []).some(s => s.toLowerCase().includes(filters.skill.toLowerCase())));
  if (filters.salary) {
    const bands = { under3: [0, 300000], '3to6': [300000, 600000], '6to10': [600000, 1000000], '10to15': [1000000, 1500000], '15to25': [1500000, 2500000], '25to40': [2500000, 4000000], over40: [4000000, Infinity] };
    const [min, max] = bands[filters.salary] || [];
    if (min !== undefined) jobs = jobs.filter(j => (j.salaryMax || 0) >= min && (j.salaryMin || 0) <= max);
  }
  if (filters.postedWithin) { const since = Date.now() - Number(filters.postedWithin) * 86400000; jobs = jobs.filter(j => dateValue(j.createdAt) >= since); }
  if (filters.sort === 'salary') jobs.sort((a, b) => (b.salaryMax || 0) - (a.salaryMax || 0));
  if (filters.sort === 'relevance' && text) jobs.sort((a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured)));
  const total = jobs.length;
  const page = Math.max(1, Number(filters.page) || 1);
  const pageSize = 8;
  return { jobs: jobs.slice((page - 1) * pageSize, page * pageSize), total, page, pages: Math.ceil(total / pageSize), pageSize, catalogSize: jobsInCache.length };
}
export const dateValue = v => v?.toMillis?.() || (v instanceof Date ? v.getTime() : new Date(v || 0).getTime());
export async function getJob(idOrSlug) {
  let item = await readDoc('jobs', idOrSlug);
  if (item && item.status === 'PUBLISHED') return item;
  const snap = await getDocs(query(col('jobs'), where('slug', '==', idOrSlug), where('status', '==', 'PUBLISHED'), limit(1)));
  return snap.empty ? null : byId(snap.docs[0]);
}
export async function listCompanies(q = '') {
  if (!companiesCache) {
    const snap = await getDocs(query(col('companies'), orderBy('name'), limit(200)));
    companiesCache = snap.docs.map(s => byId(s));
  }
  let companies = [...companiesCache];
  if (q) companies = companies.filter(c => [c.name, c.industry, c.description].join(' ').toLowerCase().includes(q.toLowerCase()));
  return companies;
}
export async function getCompany(slug) {
  const snap = await getDocs(query(col('companies'), where('slug', '==', slug), limit(1)));
  if (snap.empty) return null;
  const company = byId(snap.docs[0]);
  const jobs = await listJobs({ company: company.name, page: 1 });
  return { ...company, jobs: jobs.jobs };
}
export async function listMyCompanies(uid) {
  const snap = await getDocs(query(col('companies'), where('recruiterId', '==', uid), orderBy('name')));
  return snap.docs.map(s => byId(s));
}
export async function saveCompany(data, uid, id) {
  const slug = `${data.name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')}-${uid.slice(-5)}`;
  const payload = { ...data, name: data.name.trim(), slug, recruiterId: uid, updatedAt: serverTimestamp() };
  if (id) { await updateDoc(doc(db, 'companies', id), payload); return id; }
  const ref = await addDoc(col('companies'), { ...payload, createdAt: serverTimestamp() });
  return ref.id;
}
export async function createJob(data, uid, id) {
  const company = await readDoc('companies', data.companyId);
  if (!company) throw new Error('Company not found.');
  const category = await readDoc('categories', data.categoryId);
  if (!category) throw new Error('Choose a valid category.');
  const slug = `${data.title.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 7)}`;
  const payload = { ...data, title: data.title.trim(), slug, recruiterId: uid, companyName: company.name, companySlug: company.slug, categoryName: category.name, skills: data.skills.split(',').map(s => s.trim()).filter(Boolean), salaryMin: Number(data.salaryMin) || null, salaryMax: Number(data.salaryMax) || null, experienceMin: Number(data.experienceMin) || 0, openings: Number(data.openings) || 1, status: data.status || 'PENDING', updatedAt: serverTimestamp() };
  if (id) {
    delete payload.id; delete payload.createdAt; delete payload.slug; delete payload.featured; delete payload.views;
    payload.status = 'PENDING';
    await updateDoc(doc(db, 'jobs', id), payload);
    return id;
  }
  const ref = await addDoc(col('jobs'), { ...payload, createdAt: serverTimestamp() });
  return ref.id;
}
export async function removeJob(job) {
  const apps = await getDocs(query(col('applications'), where('jobId', '==', job.id), where('recruiterId', '==', job.recruiterId), limit(1)));
  if (!apps.empty) { await updateDoc(doc(db, 'jobs', job.id), { status: 'CLOSED', updatedAt: serverTimestamp() }); return 'closed'; }
  await deleteDoc(doc(db, 'jobs', job.id));
  return 'deleted';
}

export async function saveJob(uid, job, saved) {
  const jobId = typeof job === 'string' ? job : job.id;
  const ref = doc(db, 'savedJobs', `${uid}_${jobId}`);
  if (saved) await deleteDoc(ref);
  else {
    const source = typeof job === 'string' ? await readDoc('jobs', jobId) : job;
    const jobSnapshot = source ? Object.fromEntries(['title', 'slug', 'companyName', 'companySlug', 'categoryId', 'categoryName', 'skills', 'location', 'salaryMin', 'salaryMax', 'experienceLevel', 'workMode', 'employmentType'].filter(key => source[key] !== undefined).map(key => [key, source[key]])) : {};
    await setDoc(ref, { userId: uid, jobId, jobSnapshot, createdAt: serverTimestamp() });
  }
}
export async function listSavedJobs(uid) {
  const snap = await getDocs(query(col('savedJobs'), where('userId', '==', uid), orderBy('createdAt', 'desc')));
  const rows = await Promise.all(snap.docs.map(async s => { const row = byId(s); const job = await readDoc('jobs', row.jobId).catch(() => null); return job ? { ...job, savedAt: row.createdAt } : row.jobSnapshot?.title ? { ...row.jobSnapshot, id: row.jobId, status: 'CLOSED', savedAt: row.createdAt } : null; }));
  return rows.filter(Boolean);
}
export async function checkSaved(uid, jobId) { return (await getDoc(doc(db, 'savedJobs', `${uid}_${jobId}`))).exists(); }

export async function uploadResume(uid, file, isPrimary = false) {
  const allowed = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  if (!allowed.includes(file.type) && !/\.(pdf|doc|docx)$/i.test(file.name)) throw new Error('Choose a PDF, DOC, or DOCX file.');
  if (file.size === 0) throw new Error('That resume file is empty.');
  if (file.size > 5 * 1024 * 1024) throw new Error('Resume files must be 5 MB or smaller.');
  const ref = doc(col('resumes'));
  const chunkBytes = 384 * 1024;
  const count = Math.ceil(file.size / chunkBytes);
  await setDoc(ref, { ownerId: uid, filename: file.name, mimeType: file.type || 'application/octet-stream', sizeBytes: file.size, chunkCount: count, isPrimary, sharedWith: [], createdAt: serverTimestamp() });
  const previous = await listResumes(uid);
  if (isPrimary) await Promise.all(previous.filter(r => r.id !== ref.id && r.isPrimary).map(r => updateDoc(doc(db, 'resumes', r.id), { isPrimary: false })));
  for (let index = 0; index < count; index++) {
    const buffer = await file.slice(index * chunkBytes, (index + 1) * chunkBytes).arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.length; i += 0x8000) binary += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
    await setDoc(doc(db, 'resumes', ref.id, 'chunks', String(index).padStart(4, '0')), { index, data: btoa(binary) });
  }
  return ref.id;
}
export async function listResumes(uid) {
  const snap = await getDocs(query(col('resumes'), where('ownerId', '==', uid), orderBy('createdAt', 'desc')));
  return snap.docs.map(s => byId(s));
}
export async function setPrimaryResume(uid, resumeId) {
  const resumes = await listResumes(uid);
  const batch = writeBatch(db);
  resumes.forEach(resume => batch.update(doc(db, 'resumes', resume.id), { isPrimary: resume.id === resumeId }));
  await batch.commit();
}
export async function downloadResume(resume) {
  const snap = await getDocs(query(collection(db, 'resumes', resume.id, 'chunks'), orderBy('index')));
  const chunks = snap.docs.map(s => Uint8Array.from(atob(s.data().data), c => c.charCodeAt(0)));
  if (!chunks.length || chunks.length !== resume.chunkCount) throw new Error('The resume file is incomplete.');
  const blob = new Blob(chunks, { type: resume.mimeType || 'application/octet-stream' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = resume.filename; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export async function deleteResume(uid, resume) {
  const attached = await getDocs(query(col('applications'), where('candidateId', '==', uid), where('resumeId', '==', resume.id), limit(1)));
  if (!attached.empty) throw new Error('This resume is attached to an application and can’t be deleted.');
  const chunks = await getDocs(collection(db, 'resumes', resume.id, 'chunks'));
  const batch = writeBatch(db);
  chunks.docs.forEach(s => batch.delete(s.ref));
  await batch.commit();
  await deleteDoc(doc(db, 'resumes', resume.id));
}

export async function applyToJob({ uid, name, email, job, resume, coverLetter }) {
  const applicationId = `${job.id}_${uid}`;
  if ((await getDoc(doc(db, 'applications', applicationId))).exists()) throw new Error('You have already applied for this role.');
  const batch = writeBatch(db);
  const appRef = doc(db, 'applications', applicationId);
  const notificationRef = doc(col('notifications'));
  const recruiterNotificationRef = doc(col('notifications'));
  if (resume) batch.update(doc(db, 'resumes', resume.id), { sharedWith: arrayUnion(job.recruiterId) });
  batch.set(appRef, { jobId: job.id, jobTitle: job.title, companyName: job.companyName, recruiterId: job.recruiterId, candidateId: uid, candidateName: name, candidateEmail: email, resumeId: resume?.id || null, coverLetter: coverLetter.trim(), status: 'APPLIED', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
  batch.set(notificationRef, { userId: uid, title: 'Application sent', body: `Your application for ${job.title} is on its way.`, href: '/dashboard/applications', applicationId: appRef.id, readAt: null, createdAt: serverTimestamp() });
  batch.set(recruiterNotificationRef, { userId: job.recruiterId, title: 'New application received', body: `${name} applied for ${job.title}.`, href: '/dashboard/recruiter/candidates', applicationId: appRef.id, readAt: null, createdAt: serverTimestamp() });
  await batch.commit();
}
export async function listApplications(uid, role) {
  const field = role === 'CANDIDATE' ? 'candidateId' : 'recruiterId';
  const snap = await getDocs(query(col('applications'), where(field, '==', uid), orderBy('createdAt', 'desc'), limit(300)));
  return snap.docs.map(s => byId(s));
}
export async function updateApplication(application, status, extra = {}) {
  const batch = writeBatch(db);
  const appRef = doc(db, 'applications', application.id);
  batch.update(appRef, { status, ...(extra.scheduledAt ? { scheduledAt: new Date(extra.scheduledAt), meetingUrl: extra.meetingUrl || '', interviewNotes: extra.notes || '' } : {}), updatedAt: serverTimestamp() });
  const notificationRef = doc(col('notifications'));
  batch.set(notificationRef, { userId: application.candidateId, title: status === 'INTERVIEW_SCHEDULED' ? 'Interview invitation' : 'Application update', body: `Your application for ${application.jobTitle} is now ${status.toLowerCase().replaceAll('_', ' ')}.`, href: '/dashboard/applications', applicationId: application.id, readAt: null, createdAt: serverTimestamp() });
  await batch.commit();
}
export async function withdrawApplication(application) { await updateDoc(doc(db, 'applications', application.id), { status: 'WITHDRAWN', updatedAt: serverTimestamp() }); }

export async function listNotifications(uid) {
  const snap = await getDocs(query(col('notifications'), where('userId', '==', uid), orderBy('createdAt', 'desc'), limit(50)));
  return ordered(snap.docs.map(s => byId(s)));
}
export async function markNotificationRead(item) { await updateDoc(doc(db, 'notifications', item.id), { readAt: serverTimestamp() }); }
export async function markAllNotificationsRead(uid) {
  const items = await getDocs(query(col('notifications'), where('userId', '==', uid), where('readAt', '==', null), limit(450)));
  const batch = writeBatch(db); items.docs.forEach(s => batch.update(s.ref, { readAt: serverTimestamp() })); await batch.commit();
}
export async function saveProfile(uid, data) { await updateDoc(doc(db, 'users', uid), { ...data, skills: Array.isArray(data.skills) ? [...new Set(data.skills.map(s => s.trim()).filter(Boolean))] : data.skills, updatedAt: serverTimestamp() }); }
export async function saveNewsletter(email) {
  const normalized = email.trim().toLowerCase();
  const id = encodeURIComponent(normalized);
  await setDoc(doc(db, 'subscriptions', id), { email: normalized, active: true, createdAt: serverTimestamp() }, { merge: true });
}

export async function recruiterDashboard(uid) {
  const [jobsSnap, apps] = await Promise.all([getDocs(query(col('jobs'), where('recruiterId', '==', uid), orderBy('createdAt', 'desc'), limit(300))), listApplications(uid, 'RECRUITER')]);
  const jobs = jobsSnap.docs.map(s => byId(s));
  return { jobs, applications: apps, stats: { jobs: jobs.length, published: jobs.filter(j => j.status === 'PUBLISHED').length, applications: apps.length, pending: jobs.filter(j => j.status === 'PENDING').length, recent: apps.filter(a => Date.now() - dateValue(a.createdAt) < 30 * 86400000).length } };
}
export async function adminDashboard() {
  const [usersSnap, jobsSnap, appsSnap, companiesSnap, reportsSnap] = await Promise.all([getDocs(query(col('users'), orderBy('createdAt', 'desc'), limit(300))), getDocs(query(col('jobs'), orderBy('createdAt', 'desc'), limit(300))), getDocs(query(col('applications'), limit(500))), getDocs(query(col('companies'), limit(300))), getDocs(query(col('reportedJobs'), where('resolvedAt', '==', null), limit(200)))]);
  const usersList = usersSnap.docs.map(s => byId(s)); const jobs = jobsSnap.docs.map(s => byId(s));
  return { usersList, jobs, stats: { users: usersList.length, candidates: usersList.filter(u => u.role === 'CANDIDATE').length, recruiters: usersList.filter(u => u.role === 'RECRUITER').length, jobs: jobs.length, pendingJobs: jobs.filter(j => j.status === 'PENDING').length, applications: appsSnap.size, companies: companiesSnap.size, reports: reportsSnap.size } };
}
export async function adminApproveJob(job, status) {
  const batch = writeBatch(db);
  batch.update(doc(db, 'jobs', job.id), { status, updatedAt: serverTimestamp() });
  const note = doc(col('notifications'));
  batch.set(note, { userId: job.recruiterId, title: 'Job review complete', body: `${job.title} was ${status.toLowerCase()}.`, href: '/dashboard/recruiter/jobs', readAt: null, createdAt: serverTimestamp() });
  await batch.commit();
}
export async function adminSuspendUser(user, suspended) { await updateDoc(doc(db, 'users', user.id), { suspendedAt: suspended ? serverTimestamp() : null, updatedAt: serverTimestamp() }); }
