import { gemini } from './firebase';
import { listJobs } from './data';

async function ask(prompt) {
  if (!gemini) throw new Error('Connect Firebase first, then enable Firebase AI Logic in the Firebase console.');
  try {
    const result = await gemini.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    if (error?.message?.includes('403') || error?.message?.includes('App Check')) throw new Error('Firebase AI Logic did not accept this request. Enable the Gemini Developer API and finish App Check setup in Firebase.');
    throw new Error(error.message || 'The AI request did not complete. Try again in a moment.');
  }
}
export const analyzeResume = (resumeText, jobDescription = '') => ask(`You are an IT career coach. Review the supplied resume text only. Never invent experience or credentials. Return concise sections called Strengths, Missing keywords, and Improvements with three specific suggestions. If the job description is present, assess fit based on evidence.\n\nRESUME\n${resumeText}\n\nJOB DESCRIPTION\n${jobDescription || 'Not provided'}`);
export const analyzeSkillGap = (role, skills) => ask(`Compare a technology professional's current skills with the typical skills needed for this role. Clearly label typical skills as suggestions, identify gaps, and provide a practical learning order. Do not claim experience or certifications.\n\nTARGET ROLE: ${role}\nCURRENT SKILLS: ${skills.join(', ') || 'None supplied'}`);
export async function recommendJobs(profile) {
  const { jobs } = await listJobs({ page: 1 });
  const compact = jobs.map(j => ({ id: j.id, title: j.title, company: j.companyName, location: j.location, skills: j.skills || [], experience: j.experienceLevel }));
  const text = await ask(`Recommend only jobs in this JSON list. Compare the candidate's supplied skills, experience, and location. Return a short explanation and the exact job IDs that look relevant. Do not invent match percentages.\n\nCANDIDATE: ${JSON.stringify(profile)}\n\nAVAILABLE JOBS: ${JSON.stringify(compact)}`);
  return { text, jobs };
}
