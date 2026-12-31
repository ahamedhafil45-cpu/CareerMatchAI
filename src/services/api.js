// CareerMatch AI – Centralized API Service (Stage 8 FastAPI + Excel Workbook Integration)

function normalizeApiBaseUrl(rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return '';
  let clean = rawUrl.trim();
  // Handle accidental "KEY=VALUE" paste in hosting environment variable UI
  clean = clean.replace(/^(?:VITE_API_BASE_URL|VITE_API_URL)=/i, '').trim();
  clean = clean.replace(/\/+$/, '');
  if (!clean) return '';
  if (!clean.endsWith('/api/v1')) {
    clean = `${clean}/api/v1`;
  }
  return clean;
}

const CONFIGURED_API_BASE = normalizeApiBaseUrl(
  import.meta.env.VITE_API_BASE_URL || import.meta.env.VITE_API_URL || ''
);

const IS_LOCAL_HOST =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const API_BASE_CANDIDATES = Array.from(
  new Set(
    [
      CONFIGURED_API_BASE,
      '/api/v1',
      ...(IS_LOCAL_HOST
        ? ['http://127.0.0.1:8000/api/v1', 'http://localhost:8000/api/v1']
        : []),
    ].filter(Boolean)
  )
);

/**
 * Retrieve stored auth headers (JWT token + active user email)
 */
export function getAuthHeaders() {
  const headers = {};
  const token = sessionStorage.getItem('cm_token');
  const email = sessionStorage.getItem('cm_user_email');

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }
  if (email) {
    headers['X-User-Email'] = email;
  } else {
    try {
      const profileRaw = localStorage.getItem('cm_profile_personal');
      if (profileRaw) {
        const parsed = JSON.parse(profileRaw);
        if (parsed?.email) {
          headers['X-User-Email'] = parsed.email;
        }
      }
    } catch {
      // ignore storage parse error
    }
  }
  return headers;
}

/**
 * Base fetch wrapper with multi-endpoint fallback, timeout, auth headers, and structured error handling
 */
async function apiRequest(endpoint, options = {}) {
  const defaultHeaders = {
    'Content-Type': 'application/json',
    ...getAuthHeaders(),
  };

  // Don't set Content-Type for FormData (browser sets multipart boundary automatically)
  if (options.body instanceof FormData) {
    delete defaultHeaders['Content-Type'];
  }

  const timeoutMs = options.timeoutMs || 60000;
  let lastError = null;

  for (const baseUrl of API_BASE_CANDIDATES) {
    const url = `${baseUrl}${endpoint}`;
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

    const config = {
      ...options,
      signal: controller.signal,
      headers: {
        ...defaultHeaders,
        ...options.headers,
      },
    };

    try {
      const response = await fetch(url, config);
      clearTimeout(timeoutId);

      // If Vite proxy isn't active and returns HTML for /api/v1, try next candidate
      const contentType = response.headers.get('content-type') || '';
      if (baseUrl.startsWith('/') && contentType.includes('text/html')) {
        continue;
      }

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        const msg =
          (typeof errBody.detail === 'string' && errBody.detail) ||
          (Array.isArray(errBody.detail) && errBody.detail.map((d) => d.msg).join(', ')) ||
          errBody.message ||
          `HTTP ${response.status}`;
        const err = new Error(msg);
        err.status = response.status;
        throw err;
      }

      return await response.json();
    } catch (error) {
      clearTimeout(timeoutId);
      if (error.status) {
        // Explicit HTTP status from backend (e.g. 400, 401, 403, 422) -> do not retry another host
        throw error;
      }
      if (error.name === 'AbortError') {
        lastError = new Error('Request timed out while communicating with the AI backend. Please try again.');
      } else {
        lastError = error;
      }
    }
  }

  throw lastError || new Error('Unable to connect to the backend server.');
}

/**
 * Silently pre-warms the backend server (useful on Login/Register pages to wake Render early)
 */
export function warmupBackend() {
  const target = CONFIGURED_API_BASE
    ? CONFIGURED_API_BASE.replace(/\/api\/v1$/, '/health')
    : '/api/v1/health';
  fetch(target, { method: 'GET', cache: 'no-store' }).catch(() => {});
}

/**
 * Authentication APIs (Backed directly by FastAPI + Excel Workbook Database)
 */
export async function registerUser({ full_name, email, password, target_role = 'Data Scientist' }) {
  const normEmail = email.trim().toLowerCase();
  const cleanName = full_name.trim() || normEmail.split('@')[0];

  const res = await apiRequest('/auth/register', {
    method: 'POST',
    body: JSON.stringify({
      full_name: cleanName,
      email: normEmail,
      password,
      target_role,
    }),
  });
  try {
    localStorage.setItem('cm_last_registered_email', normEmail);
    localStorage.removeItem('cm_local_users');
  } catch {
    // ignore storage errors
  }
  return res;
}

export async function loginUser({ email, password }) {
  const normEmail = email.trim().toLowerCase();

  const res = await apiRequest('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email: normEmail, password }),
  });
  try {
    localStorage.setItem('cm_last_registered_email', normEmail);
    localStorage.removeItem('cm_local_users');
  } catch {
    // ignore storage errors
  }
  return res;
}

export async function getCurrentUserProfile() {
  return apiRequest('/auth/me');
}

/**
 * Feature 1: Dashboard Summary API
 */
export async function getDashboardSummary() {
  return apiRequest('/dashboard/summary');
}

/**
 * Feature 2: Upload and analyze a PDF resume
 * @param {File} file - PDF file to analyze
 * @param {string} [targetRole] - Optional target role
 * @returns {Promise} Analysis results from FastAPI ML pipeline
 */
export async function analyzeResume(file, targetRole = '') {
  const formData = new FormData();
  formData.append('resume', file);
  if (targetRole) {
    formData.append('target_role', targetRole);
  }

  const res = await apiRequest('/analyze-resume', {
    method: 'POST',
    body: formData,
    timeoutMs: 60000,
  });

  try {
    sessionStorage.setItem('cm_latest_analysis', JSON.stringify(res));
    window.dispatchEvent(new Event('analysisUpdated'));
  } catch {
    // ignore storage quota errors
  }

  return res;
}

/**
 * Feature 3: Smart Job Recommendation & Match Score APIs
 */
export async function getRecommendations(payload = {}) {
  return apiRequest('/jobs/recommend', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getJobs(filters = {}) {
  const cleanFilters = {};
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') {
      cleanFilters[k] = v;
    }
  });
  const queryString = new URLSearchParams(cleanFilters).toString();
  const endpoint = queryString ? `/jobs?${queryString}` : '/jobs';
  return apiRequest(endpoint);
}

export async function getJobMatchScore(payload = {}) {
  return apiRequest('/jobs/match-score', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Feature 4: Skill Gap Analysis APIs
 */
export async function analyzeSkillGap(payload = {}) {
  return apiRequest('/skill-gap/analyze', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function getBenchmarkRoles() {
  return apiRequest('/skill-gap/roles');
}

/**
 * Feature 5: Resume Improvement Suggestions API
 */
export async function generateResumeSuggestions(payload = {}) {
  return apiRequest('/suggestions/generate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

/**
 * Feature 6: Analysis History APIs
 */
export async function getAnalysisHistory() {
  return apiRequest('/analysis-history');
}

export async function getAnalysis(id) {
  return apiRequest(`/analysis/${id}`);
}

export async function deleteAnalysisRecord(id) {
  return apiRequest(`/history/${id}`, {
    method: 'DELETE',
  });
}

/**
 * Helper to load the user's latest analysis (from sessionStorage or backend history)
 */
export async function loadLatestUserAnalysis() {
  try {
    const cached = sessionStorage.getItem('cm_latest_analysis');
    if (cached) {
      const parsed = JSON.parse(cached);
      const currentEmail = (sessionStorage.getItem('cm_user_email') || '').toLowerCase();
      const cachedEmail = (parsed?.storage?.user_email || parsed?.user_email || '').toLowerCase();
      if (!currentEmail || !cachedEmail || currentEmail === cachedEmail) {
        return parsed;
      }
    }
  } catch {
    // ignore parse error
  }

  try {
    const histRes = await getAnalysisHistory();
    const first = histRes?.history?.[0];
    if (first?.analysis_id) {
      const detail = await getAnalysis(first.analysis_id);
      if (detail) {
        const normalized = normalizeStoredDetailToLiveShape(detail);
        sessionStorage.setItem('cm_latest_analysis', JSON.stringify(normalized));
        return normalized;
      }
    }
  } catch {
    // ignore if backend has no records yet
  }
  return null;
}

/**
 * Converts a stored Excel detail record from GET /api/v1/analysis/{id} into the exact shape
 * returned by POST /api/v1/analyze-resume so all pages can consume both seamlessly.
 */
export function normalizeStoredDetailToLiveShape(detail) {
  if (!detail) return null;
  if (detail.classification && detail.skills) {
    return detail;
  }
  const allSkills = detail.extracted_skills || [];
  return {
    analysis_id: detail.analysis_id,
    resume_id: detail.resume_id,
    user_email: detail.user_email,
    filename: detail.filename || 'Resume.pdf',
    file_metadata: {
      page_count: 1,
      file_size_bytes: detail.file_size_bytes || 0,
      word_count: detail.word_count || 0,
      education_extracted: detail.education_summary ? [detail.education_summary] : [],
      estimated_years_experience: detail.experience_years || 0,
      projects_extracted: [],
    },
    classification: {
      predicted_career_role: detail.predicted_role || 'Data Scientist',
      role_confidence_percentage: detail.role_confidence_pct || 0,
      top_3_predicted_roles: detail.top_3_roles || [],
      predicted_macro_domain: detail.predicted_domain || 'INFORMATION-TECHNOLOGY',
    },
    skills: {
      total_skills_identified: allSkills.length,
      all_skills: allSkills,
      skills_by_category: {},
    },
    resume_quality_score: detail.overall_resume_score || 0,
    skill_gap_analysis: detail.skill_gap || {},
    resume_suggestions: detail.suggestions || {},
    job_recommendations: detail.recommended_jobs || [],
    analyzed_at: detail.analyzed_at,
  };
}

export default {
  warmupBackend,
  registerUser,
  loginUser,
  getCurrentUserProfile,
  getDashboardSummary,
  analyzeResume,
  getRecommendations,
  getJobs,
  getJobMatchScore,
  analyzeSkillGap,
  getBenchmarkRoles,
  generateResumeSuggestions,
  getAnalysisHistory,
  getAnalysis,
  deleteAnalysisRecord,
  loadLatestUserAnalysis,
  normalizeStoredDetailToLiveShape,
};
