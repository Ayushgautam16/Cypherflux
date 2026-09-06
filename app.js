const state = {
  token: localStorage.getItem('transcriva_token') || '',
  user: null,
  role: 'member',
  theme: localStorage.getItem('transcriva_theme') || 'light',
  route: 'dashboard',
  bootstrap: null,
  authMode: 'login',
  analysis: null,
  analysisChat: [],
  analysisJob: null,
  demoMode: false,
  filters: { status: 'All', priority: 'All', member: 'All' },
};

const nav = document.getElementById('nav');
const authScreen = document.getElementById('authScreen');
const workspace = document.getElementById('workspace');
const pageTitle = document.getElementById('pageTitle');
const pageSubtitle = document.getElementById('pageSubtitle');
const pageEyebrow = document.getElementById('pageEyebrow');
const kpiGrid = document.getElementById('kpiGrid');
const primaryPanel = document.getElementById('primaryPanel');
const secondaryPanel = document.getElementById('secondaryPanel');
const tertiaryPanel = document.getElementById('tertiaryPanel');
const themeToggle = document.getElementById('themeToggle');
const authError = document.getElementById('authError');

const DEMO_ACCOUNTS = {
  admin: { username: 'ayush@transcriva.ai', password: 'admin123' },
  'member-maria': { username: 'maria@transcriva.ai', password: 'member123' },
  'member-rahul': { username: 'rahul@transcriva.ai', password: 'member123' },
  'member-anujha': { username: 'anujha@transcriva.ai', password: 'member123' },
};

const navConfig = {
  admin: [
    ['Dashboard', 'dashboard', 'Overview'],
    ['My Tasks', 'my-tasks', 'Private tasks'],
    ['Task Management', 'admin/tasks', 'Kanban board'],
    ['Meeting Analysis', 'meeting-analysis', 'Analyze'],
    ['Meeting History', 'meeting-history', 'Archive'],
    ['Task Suggestions', 'admin/task-suggestions', 'Review queue'],
    ['Team', 'admin/team', 'Members'],
    ['Settings', 'settings', 'Preferences'],
  ],
  member: [
    ['Dashboard', 'dashboard', 'Overview'],
    ['My Tasks', 'my-tasks', 'Private tasks'],
    ['Meeting History', 'my-meetings', 'Archive'],
    ['Profile', 'profile', 'Identity'],
    ['Settings', 'settings', 'Preferences'],
  ],
};

const SHARED_DEMO_TASKS = [
  { id: 't1', title: 'Prepare client proposal', description: 'Source: Client Strategy Sync', status: 'Pending', priority: 'High', due_date: '2026-08-12', assigned_to: 'Maria', meeting_title: 'Client Strategy Sync' },
  { id: 't2', title: 'Review API notes', description: 'Source: Product Review', status: 'In Progress', priority: 'Medium', due_date: '2026-08-14', assigned_to: 'Maria', meeting_title: 'Product Review' },
  { id: 't3', title: 'Finalize mobile UI', description: 'Source: Product Review', status: 'Pending', priority: 'High', due_date: '2026-08-15', assigned_to: 'Anuja', meeting_title: 'Product Review' },
  { id: 't4', title: 'Send client proposal', description: 'Source: Client Strategy Sync', status: 'Pending', priority: 'High', due_date: '2026-08-12', assigned_to: 'Rahul', meeting_title: 'Client Strategy Sync' },
];

const LOCAL_DEMO_DATA = {
  admin: {
    user: { id: 'u1', name: 'Ayush Gautam', username: 'ayush@transcriva.ai', role: 'admin', avatar: 'A' },
    nav: navConfig.admin,
    kpis: [],
    meetings: [
      { title: 'Client Strategy Sync', created_at: new Date().toISOString(), duration: '42m', participants: 'Ayush Gautam, Maria, Rahul', summary: 'Summary ready', action_items: '1. Prepare the Q3 marketing report\n2. Review the API integration\n3. Send the client proposal' },
      { title: 'Product Review', created_at: new Date().toISOString(), duration: '28m', participants: 'Ayush Gautam, Anuja', summary: 'Summary ready', action_items: '1. Finalize the mobile UI\n2. Update release notes' },
    ],
    suggestions: [
      { id: 's1', meeting_id: 'm1', meeting_title: 'Client Strategy Sync', title: 'Prepare the Q3 marketing report', description: 'Extracted from Client Strategy Sync', ai_confidence: '94%', suggested_assignee: 'Maria', suggested_priority: 'high', suggested_due_date: '2026-08-14' },
      { id: 's2', meeting_id: 'm2', meeting_title: 'Product Review', title: 'Review the API integration', description: 'Extracted from Product Review', ai_confidence: '88%', suggested_assignee: 'Rahul', suggested_priority: 'medium', suggested_due_date: '2026-08-12' },
    ],
    team: [
      { name: 'Ayush Gautam', role: 'Admin', assigned: 0, in_progress: 0, completed: 0, percent: '0%' },
      { name: 'Maria', role: 'Member', assigned: 2, in_progress: 1, completed: 0, percent: '0%' },
      { name: 'Rahul', role: 'Member', assigned: 1, in_progress: 0, completed: 0, percent: '0%' },
      { name: 'Anuja', role: 'Member', assigned: 1, in_progress: 0, completed: 0, percent: '0%' },
    ],
    tasks: SHARED_DEMO_TASKS,
    all_tasks: SHARED_DEMO_TASKS,
  },
  member: {
    user: { id: 'u2', name: 'Maria', username: 'maria@transcriva.ai', role: 'member', avatar: 'M' },
    nav: navConfig.member,
    kpis: [],
    meetings: [
      { title: 'Client Strategy Sync', created_at: new Date().toISOString(), duration: '42m', participants: 'Ayush Gautam, Maria, Rahul', summary: 'Summary ready', action_items: '1. Prepare the Q3 marketing report' },
    ],
    suggestions: [],
    team: [],
    tasks: SHARED_DEMO_TASKS.filter(t => t.assigned_to.toLowerCase().includes('maria')),
    all_tasks: SHARED_DEMO_TASKS,
  },
};

function getOfflineDemoProfile(accountKey) {
  const allTasks = LOCAL_DEMO_DATA.admin.all_tasks || SHARED_DEMO_TASKS;
  if (accountKey === 'admin') {
    return {
      ...LOCAL_DEMO_DATA.admin,
      tasks: allTasks,
      all_tasks: allTasks,
    };
  }

  let name = 'Maria';
  let id = 'u2';
  let username = 'maria@transcriva.ai';
  let avatar = 'M';

  if (accountKey === 'member-rahul') {
    name = 'Rahul';
    id = 'u3';
    username = 'rahul@transcriva.ai';
    avatar = 'R';
  } else if (accountKey === 'member-anujha') {
    name = 'Anuja';
    id = 'u4';
    username = 'anujha@transcriva.ai';
    avatar = 'N';
  }

  const userTasks = allTasks.filter(t => (t.assigned_to || t.assignee || '').toLowerCase().includes(name.toLowerCase()));

  return {
    ...LOCAL_DEMO_DATA.member,
    user: { id, name, username, role: 'member', avatar },
    nav: navConfig.member,
    tasks: userTasks,
    all_tasks: allTasks,
  };
}

function api(path, options = {}) {
  const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
  if (state.token) headers.Authorization = `Bearer ${state.token}`;
  return fetch(path, { ...options, headers }).then(async (res) => {
    const text = await res.text();
    let data = {};
    try { data = text ? JSON.parse(text) : {}; } catch { data = { raw: text }; }
    if (!res.ok) {
      if (res.status === 404 || res.status === 500) {
        console.warn(`API ${path} returned ${res.status}, executing fallback handler:`, data);
        return handleDemoRequest(path, options);
      }
      throw new Error(data.error || 'Request failed');
    }
    return data;
  }).catch((err) => {
    if (path !== '/api/login' && path !== '/api/bootstrap') {
      console.warn(`API error on ${path}, executing fallback handler:`, err);
      return handleDemoRequest(path, options);
    }
    throw err;
  });
}

function handleDemoRequest(path, options = {}) {
  if (path === '/api/bootstrap') {
    return state.bootstrap;
  }
  if (path === '/api/logout') {
    return { ok: true };
  }
  if (path === '/api/analyze') {
    const payload = JSON.parse(options.body || '{}');
    const jobId = `demo-job-${Date.now()}`;
    state.analysisJob = {
      jobId,
      status: 'running',
      message: 'Running demo analysis...',
    };
    renderAnalysisBanner();
    setTimeout(async () => {
      const meetingTitle = payload.source ? `Analysis for ${String(payload.source).slice(0, 24)}` : 'Demo Meeting Analysis';
      const meeting = {
        id: `demo-${Date.now()}`,
        title: meetingTitle,
        summary: 'Demo summary generated locally.',
        transcript: 'Demo transcript content.',
        action_items: '1. Prepare the Q3 marketing report\n2. Review the API integration',
        decisions: '1. Approve design direction',
        questions: '1. Can we finalize the deadline?',
      };
      const suggestion = {
        id: `s-${Date.now()}`,
        meeting_id: meeting.id,
        meeting_title: meeting.title,
        title: 'Prepare the Q3 marketing report',
        description: 'Extracted from demo analysis',
        ai_confidence: '94%',
        suggested_assignee: 'Maria',
        suggested_priority: 'high',
        suggested_due_date: '2026-08-14',
      };
      state.analysis = { meeting, suggestions_added: 1 };
      state.bootstrap = state.bootstrap || getOfflineDemoProfile(state.role === 'admin' ? 'admin' : 'member-maria');
      state.bootstrap.meetings = [meeting, ...(state.bootstrap.meetings || [])];
      state.bootstrap.suggestions = [suggestion, ...(state.bootstrap.suggestions || [])];
      await finishAnalysisJob({
        status: 'completed',
        message: 'Analysis complete',
        meeting,
        suggestions_added: 1,
      });
      
    }, 1500);
    return { job_id: jobId, status: 'running', message: 'Analysis started in background.' };
  }
  if (path.startsWith('/api/analyze/status')) {
    const job = state.analysisJob || {};
    const payload = {
      job_id: job.jobId,
      status: job.status || 'running',
      message: job.message || '',
    };
    if (job.status === 'completed') {
      payload.meeting = job.meeting;
      payload.suggestions_added = job.suggestions_added || 0;
    }
    if (job.status === 'error') {
      payload.error = job.error || job.message;
    }
    return payload;
  }
  if (path === '/api/tasks/create') {
    if (state.role !== 'admin') {
      throw new Error('Only admins can create tasks.');
    }
    const payload = JSON.parse(options.body || '{}');
    const assigned_to = payload.assignee || payload.assigned_to || 'Unassigned';
    const newTask = {
      id: `t-${Date.now()}`,
      title: payload.title || payload.description || 'New Task',
      description: payload.description || payload.title || 'Manually created task',
      status: payload.status || 'Pending',
      priority: payload.priority || 'Medium',
      due_date: payload.due_date || 'Not specified',
      assigned_to: assigned_to,
      meeting_title: payload.meeting_title || 'Direct Task',
    };

    if (!LOCAL_DEMO_DATA.admin.all_tasks) LOCAL_DEMO_DATA.admin.all_tasks = SHARED_DEMO_TASKS;
    LOCAL_DEMO_DATA.admin.all_tasks.unshift(newTask);
    if (!SHARED_DEMO_TASKS.includes(newTask)) SHARED_DEMO_TASKS.unshift(newTask);

    if (state.bootstrap) {
      if (!state.bootstrap.all_tasks) state.bootstrap.all_tasks = [];
      state.bootstrap.all_tasks.unshift(newTask);
      const assigneeLower = assigned_to.toLowerCase();
      const currentUserNameLower = (state.user?.name || '').toLowerCase();
      if (state.role === 'admin' || (currentUserNameLower && assigneeLower.includes(currentUserNameLower.split(' ')[0]))) {
        if (!state.bootstrap.tasks) state.bootstrap.tasks = [];
        state.bootstrap.tasks.unshift(newTask);
      }
    }
    const memberKeys = ['member-maria', 'member-rahul', 'member-anujha'];
    memberKeys.forEach((key) => {
      const profile = LOCAL_DEMO_DATA[key];
      const memberName = (profile?.user?.name || '').toLowerCase();
      if (memberName && assigned_to.toLowerCase().includes(memberName.split(' ')[0])) {
        profile.tasks = [newTask, ...(profile.tasks || [])];
      }
    });
    return { ok: true, task: newTask, task_id: newTask.id, assigned_to: assigned_to }; 
  }
  if (path === '/api/tasks/update') {
    const payload = JSON.parse(options.body || '{}');
    const tasks = state.bootstrap?.tasks || [];
    const task = tasks.find(item => String(item.id) === String(payload.task_id));
    if (task && payload.action === 'status') {
      task.status = payload.value;
    }
    return { ok: true };
  }
  if (path === '/api/task-suggestions/approve') {
    const payload = JSON.parse(options.body || '{}');
    const suggestions = state.bootstrap?.suggestions || LOCAL_DEMO_DATA.admin.suggestions || [];
    const idx = suggestions.findIndex(item => String(item.id) === String(payload.id));
    if (idx >= 0) suggestions.splice(idx, 1);

    const assigned_to = payload.assignee || payload.assigned_to || 'Unassigned';
    const newTask = {
      id: `t-${Date.now()}`,
      title: payload.title || payload.description || 'Approved task',
      description: payload.description || payload.title || 'Approved via admin review',
      status: 'Pending',
      priority: payload.priority || 'Medium',
      due_date: payload.due_date || 'Not specified',
      assigned_to: assigned_to,
      meeting_title: payload.meeting_title || 'Meeting Review',
    };

    if (LOCAL_DEMO_DATA.admin.all_tasks) LOCAL_DEMO_DATA.admin.all_tasks.unshift(newTask);
    if (LOCAL_DEMO_DATA.admin.tasks) LOCAL_DEMO_DATA.admin.tasks.unshift(newTask);

    const assigneeLower = assigned_to.toLowerCase();
    const memberKeys = ['member-maria', 'member-rahul', 'member-anujha'];
    memberKeys.forEach((key) => {
      const profile = LOCAL_DEMO_DATA[key];
      const memberName = (profile?.user?.name || '').toLowerCase();
      if (memberName && assigneeLower.includes(memberName.split(' ')[0])) {
        profile.tasks = [newTask, ...(profile.tasks || [])];
      }
    });

    if (state.bootstrap) {
      if (!state.bootstrap.all_tasks) state.bootstrap.all_tasks = [];
      state.bootstrap.all_tasks.unshift(newTask);
      const currentUserNameLower = (state.user?.name || '').toLowerCase();
      if (state.role === 'admin' || (currentUserNameLower && assigneeLower.includes(currentUserNameLower.split(' ')[0]))) {
        if (!state.bootstrap.tasks) state.bootstrap.tasks = [];
        state.bootstrap.tasks.unshift(newTask);
      }
    }
    return { ok: true, task: newTask, task_id: newTask.id, assigned_to: assigned_to };
  }
  if (path === '/api/task-suggestions/reject') {
    const payload = JSON.parse(options.body || '{}');
    const suggestions = state.bootstrap?.suggestions || [];
    const idx = suggestions.findIndex(item => String(item.id) === String(payload.id));
    if (idx >= 0) suggestions.splice(idx, 1);
    return { ok: true };
  }
  if (path === '/api/meetings/delete') {
    const payload = JSON.parse(options.body || '{}');
    const meetingId = payload.meeting_id || payload.id;
    if (state.bootstrap?.meetings) {
      state.bootstrap.meetings = state.bootstrap.meetings.filter(m => String(m.id) !== String(meetingId));
    }
    if (state.bootstrap?.suggestions) {
      state.bootstrap.suggestions = state.bootstrap.suggestions.filter(s => String(s.meeting_id) !== String(meetingId));
    }
    return { ok: true };
  }
  if (path === '/api/chat') {
    const payload = JSON.parse(options.body || '{}');
    const question = (payload.question || '').trim();
    const meeting = state.analysis?.meeting;
    const transcript = meeting?.transcript || meeting?.summary || '';
    const answer = transcript
      ? `Based on the meeting summary: ${String(transcript).slice(0, 220)}...`
      : 'Run a meeting analysis first, then ask questions about the transcript.';
    if (!state.analysisChat) state.analysisChat = [];
    state.analysisChat.push({ role: 'user', text: question });
    state.analysisChat.push({ role: 'assistant', text: answer });
    return { answer, meeting_id: payload.meeting_id };
  }
  return { ok: true };
}

function setTheme(mode) {
  state.theme = mode;
  document.body.dataset.theme = mode === 'light' ? 'light' : 'dark';
  themeToggle.textContent = mode === 'light' ? 'Light mode: Cream' : 'Dark mode: Brown';
  localStorage.setItem('transcriva_theme', mode);
}

function badgeClass(priority = '') {
  const value = String(priority).toLowerCase();
  if (value.includes('urgent') || value.includes('high')) return 'red';
  if (value.includes('medium')) return 'orange';
  return 'gray';
}

function renderNav() {
  const items = state.bootstrap?.nav || navConfig[state.role];
  nav.innerHTML = items.map(([label, route, meta]) => `
    <div class="nav-item ${state.route === route ? 'active' : ''}" data-route="${route}">
      <div>
        <div>${label}</div>
        <small>${meta}</small>
      </div>
      <span>›</span>
    </div>
  `).join('');
}

function updateNavActive() {
  if (!nav) return;
  nav.querySelectorAll('.nav-item').forEach(el => {
    el.classList.toggle('active', el.dataset.route === state.route);
  });
}

function renderMainPanels() {
  renderDashboard();
}

function softUiRefresh({ panels = false, kpis = true } = {}) {
  if (kpis) renderKpis();
  renderAnalysisBanner();
  if (panels) renderMainPanels();
}

function renderKpis() {
  if (!state.bootstrap) return;
  let kpis = [];
  if (state.role === 'admin') {
    const meetings = state.bootstrap.meetings || [];
    const suggestions = state.bootstrap.suggestions || [];
    const allTasks = state.bootstrap.all_tasks || state.bootstrap.tasks || [];
    const activeTasks = allTasks.filter(t => !['completed', 'done'].includes(String(t.status).toLowerCase()));
    const completedTasks = allTasks.filter(t => ['completed', 'done'].includes(String(t.status).toLowerCase()));

    kpis = [
      ['Total Meetings', meetings.length, '+12%'],
      ['Pending Suggestions', suggestions.length, `${suggestions.length} in queue`],
      ['Active Tasks', activeTasks.length, `${activeTasks.length} active`],
      ['Completed Tasks', completedTasks.length, `${completedTasks.length} completed`],
      ['Overdue Tasks', 1, '-1 this week'],
      ['Team Members', (state.bootstrap.team || []).length || 4, 'All online'],
    ];
  } else {
    const tasks = state.bootstrap.tasks || [];
    const pending = tasks.filter(t => String(t.status).toLowerCase().includes('pending'));
    const inProg = tasks.filter(t => String(t.status).toLowerCase().includes('progress'));
    const done = tasks.filter(t => ['completed', 'done'].includes(String(t.status).toLowerCase()));

    kpis = [
      ['My Pending', pending.length, `${pending.length} pending`],
      ['In Progress', inProg.length, `${inProg.length} active`],
      ['Completed', done.length, `${done.length} completed`],
      ['Overdue', 0, 'On track'],
    ];
  }

  kpiGrid.innerHTML = kpis.map(([label, value, delta]) => `
    <article class="kpi-card">
      <div class="meta">${label}</div>
      <div class="value">${value}</div>
      <div class="delta">${delta}</div>
    </article>
  `).join('');
}

function syncAnalysisFormFromState() {
  const savedSrcType = state.analysisSourceType || 'youtube';
  const sourceTypeEl = document.getElementById('analysisSourceType');
  if (sourceTypeEl) sourceTypeEl.value = savedSrcType;

  const textLabel = document.getElementById('analysisTextLabel');
  const fileLabel = document.getElementById('analysisFileLabel');
  const localLabel = document.getElementById('analysisLocalLabel');
  if (textLabel) textLabel.style.display = savedSrcType === 'youtube' ? 'grid' : 'none';
  if (fileLabel) fileLabel.style.display = savedSrcType === 'upload' ? 'grid' : 'none';
  if (localLabel) localLabel.style.display = savedSrcType === 'localfile' ? 'grid' : 'none';

  const sourceEl = document.getElementById('analysisSource');
  const localSourceEl = document.getElementById('analysisSourceLocal');
  if (sourceEl && state.analysisSource) sourceEl.value = state.analysisSource;
  if (localSourceEl && state.analysisLocalSource) localSourceEl.value = state.analysisLocalSource;

  updateAnalysisFileDisplay();
}

function updateAnalysisFileDisplay() {
  const nameEl = document.getElementById('analysisFileName');
  if (!nameEl) return;
  nameEl.textContent = state.analysisFileName || 'No file chosen';
  nameEl.classList.toggle('empty', !state.analysisFileName);
  if (state.analysisFileName) {
    nameEl.title = state.analysisFileName;
  } else {
    nameEl.removeAttribute('title');
  }
}

function handleAnalysisFileSelected(fileInput) {
  const file = fileInput?.files?.[0] || null;
  state.analysisFile = file;
  state.analysisFileName = file ? file.name : '';
  updateAnalysisFileDisplay();
}

function bindAnalysisFileInput() {
  const fileInput = document.getElementById('analysisFile');
  const fileBtn = document.getElementById('analysisFileBtn');
  if (!fileInput) return;

  fileBtn.onclick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    fileInput.click();
  };

  fileInput.onchange = () => handleAnalysisFileSelected(fileInput);
  updateAnalysisFileDisplay();
}

const PIPELINE_STEPS = [
  'Audio Processing',
  'Transcription',
  'Title Generation',
  'Summarisation',
  'Extraction',
  'Requirements Document',
  'Solution Design',
  'RAG Engine',
];

function escapeHtml(value) {
  return String(value || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function slugifyFilename(value) {
  return String(value || 'meeting')
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/\s+/g, '_')
    .slice(0, 48) || 'meeting';
}

function downloadTextFile(filename, content) {
  if (!content) return;
  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

function findMeetingById(meetingId) {
  if (!meetingId) return null;
  if (String(state.analysis?.meeting?.id) === String(meetingId)) {
    return state.analysis.meeting;
  }
  return (state.bootstrap?.meetings || []).find(item => String(item.id) === String(meetingId)) || null;
}

function renderProjectDocuments(meeting, meetingId = '') {
  if (!meeting) return '';
  const req = meeting.requirements_doc || '';
  const sol = meeting.solution_design || '';
  if (!req && !sol) {
    return '<div class="form-note">Project documents will appear here after the next meeting analysis.</div>';
  }
  const idAttr = meetingId ? ` data-meeting-id="${meetingId}"` : '';
  return `
    <article class="meeting-card doc-card"${idAttr}>
      <strong>Project Documents</strong>
      <div class="doc-actions">
        ${req ? `<button type="button" class="ghost-btn" data-download-doc="requirements">Download Requirements Doc</button>` : ''}
        ${sol ? `<button type="button" class="ghost-btn" data-download-doc="solution">Download Solution Design</button>` : ''}
      </div>
      ${req ? `
        <details class="doc-panel">
          <summary>Requirements Document</summary>
          <pre class="doc-preview mono">${escapeHtml(req)}</pre>
        </details>
      ` : ''}
      ${sol ? `
        <details class="doc-panel">
          <summary>Solution Design</summary>
          <pre class="doc-preview mono">${escapeHtml(sol)}</pre>
        </details>
      ` : ''}
    </article>
  `;
}

function handleDocumentDownload(meetingId, kind) {
  const meeting = findMeetingById(meetingId);
  if (!meeting) return;
  const base = slugifyFilename(meeting.title);
  if (kind === 'requirements' && meeting.requirements_doc) {
    downloadTextFile(`${base}_requirements.txt`, meeting.requirements_doc);
    return;
  }
  if (kind === 'solution' && meeting.solution_design) {
    downloadTextFile(`${base}_solution_design.txt`, meeting.solution_design);
  }
}

function renderMeetingChatPanel() {
  const meetingId = state.analysis?.meeting?.id;
  const messages = state.analysisChat || [];
  const disabled = !meetingId;
  return cardShell('Meeting Chat Assistant', 'Ask questions about the analyzed meeting transcript', `
    <div class="chat-panel${disabled ? ' disabled' : ''}">
      <div class="chat-log" id="meetingChatLog">
        ${messages.length ? messages.map(msg => `
          <div class="chat-bubble ${msg.role}">
            <strong>${msg.role === 'user' ? 'You' : 'Assistant'}</strong>
            <div>${msg.text}</div>
          </div>
        `).join('') : `<div class="form-note">${disabled ? 'Run meeting analysis first to enable chat.' : 'Ask anything about decisions, action items, or summary.'}</div>`}
      </div>
      <form id="meetingChatForm" class="chat-input-row">
        <input id="meetingChatInput" type="text" placeholder="Ask about this meeting..." ${disabled ? 'disabled' : ''} autocomplete="off">
        <button type="submit" class="primary-btn" ${disabled ? 'disabled' : ''}>Ask</button>
      </form>
    </div>
  `);
}

function renderMeetingAnalysisSidePanels() {
  const meeting = state.analysis?.meeting;
  secondaryPanel.innerHTML = cardShell('Analysis Results', 'Latest run', state.analysis ? `
    <div class="grid-cards">
      <article class="meeting-card">
        <strong>${meeting?.title || 'Meeting title'}</strong>
        <div class="muted"><strong>Summary:</strong></div>
        <div class="muted mono summary-block">${escapeHtml(meeting?.summary || 'Summary not available yet.')}</div>
      </article>
      <article class="meeting-card"><strong>Action Items</strong><div class="muted mono">${meeting?.action_items || ''}</div></article>
      ${renderProjectDocuments(meeting, meeting?.id || '')}
    </div>
  ` : `<div class="form-note">No analysis run yet.</div>`);
  tertiaryPanel.innerHTML = state.analysis?.meeting?.id
    ? renderMeetingChatPanel()
    : cardShell('Pipeline Status', 'Live processing steps', `
      <div id="pipelineSteps" style="display:flex; flex-direction:column; gap:10px; padding:4px 0">
        ${PIPELINE_STEPS.map((step, i) =>
      `<div class="pipeline-step" id="pipe-step-${i}" style="display:flex; align-items:center; gap:12px; padding:10px 14px; border-radius:12px; background:rgba(255,255,255,0.03); border:1px solid rgba(255,255,255,0.06); transition:all 0.4s ease">
            <span class="pipe-icon" style="width:20px; height:20px; border-radius:50%; display:grid; place-items:center; font-size:0.75rem; background:rgba(255,255,255,0.06); color:rgba(255,255,255,0.3); flex-shrink:0">○</span>
            <span style="font-size:0.88rem; color:rgba(255,255,255,0.45)">${step}</span>
          </div>`
    ).join('')}
      </div>
    `);
  bindMeetingChatForm();
}

async function sendMeetingChat(question) {
  const meetingId = state.analysis?.meeting?.id;
  if (!meetingId || !question.trim()) return;
  if (!state.analysisChat) state.analysisChat = [];
  state.analysisChat.push({ role: 'user', text: question.trim() });
  renderMeetingAnalysisSidePanels();
  const log = document.getElementById('meetingChatLog');
  if (log) log.scrollTop = log.scrollHeight;

  try {
    const result = await api('/api/chat', {
      method: 'POST',
      body: JSON.stringify({ meeting_id: meetingId, question: question.trim() }),
    });
    state.analysisChat.push({ role: 'assistant', text: result.answer || 'No answer returned.' });
  } catch (err) {
    state.analysisChat.push({ role: 'assistant', text: `Could not get an answer: ${err.message}` });
  }
  renderMeetingAnalysisSidePanels();
  const updatedLog = document.getElementById('meetingChatLog');
  if (updatedLog) updatedLog.scrollTop = updatedLog.scrollHeight;
}

function bindMeetingChatForm() {
  const form = document.getElementById('meetingChatForm');
  if (!form) return;
  form.onsubmit = async (e) => {
    e.preventDefault();
    const input = document.getElementById('meetingChatInput');
    const value = input?.value || '';
    if (!value.trim()) return;
    if (input) input.value = '';
    await sendMeetingChat(value);
  };
}

function cardShell(title, subtitle, body) {
  return `<div class="panel"><div class="section-head"><div><h3>${title}</h3><div class="muted">${subtitle}</div></div></div>${body}</div>`;
}

function taskCard(task, actions = true) {
  const priority = task.priority || task.suggested_priority || 'low';
  return `
    <article class="task-card" draggable="false" data-task-id="${task.id || ''}">
      <div class="task-head">
        <div>
          <strong>${task.title || task.task_description || 'Untitled task'}</strong>
          <div class="muted">${task.description || task.task_description || ''}</div>
        </div>
        <span class="badge ${badgeClass(priority)}">${priority}</span>
      </div>
      <div class="muted">${task.meeting_title || task.session_title || 'Source meeting'}</div>
      <div class="muted">Due: ${task.due_date || task.deadline || task.suggested_due_date || 'Not specified'} • Assigned: ${task.assigned_to || task.suggested_assignee || 'Unassigned'}</div>
      ${actions ? `<div class="task-actions">
        <button data-action="status" data-value="Pending">Pending</button>
        <button data-action="status" data-value="In Progress">In Progress</button>
        <button data-action="status" data-value="Completed">Completed</button>
      </div>` : ''}
    </article>
  `;
}

function renderDashboard() {
  if (!state.bootstrap) return;
  const role = state.user?.role || 'member';
  pageEyebrow.textContent = role === 'admin' ? 'Admin Workspace' : 'Member Workspace';
  pageTitle.textContent = role === 'admin' ? 'Good morning, Ayush Gautam' : `Welcome back, ${state.user?.name || 'Member'}`;
  pageSubtitle.textContent = role === 'admin' ? 'Here’s what’s happening with your team.' : 'Your private tasks and meetings are ready.';

  if (state.route === 'dashboard') {
    if (role === 'admin') {
      primaryPanel.innerHTML = cardShell('Recent Meetings', 'Latest processed sessions and extracted task count', `
        <div class="grid-cards">
          ${(state.bootstrap.meetings || []).map(m => `
            <article class="meeting-card">
              <div class="task-head">
                <div>
                  <strong>${m.title}</strong>
                  <div class="muted">${m.created_at ? new Date(m.created_at).toLocaleDateString() : ''} • ${m.duration || '--'} • ${m.participants || ''}</div>
                </div>
                <span class="badge orange">${m.summary ? 'Summary ready' : 'Processing'}</span>
              </div>
              <div class="muted">${(m.action_items || '').split('\n').filter(Boolean).length || 0} tasks extracted from this meeting.</div>
            </article>
          `).join('') || `<div class="form-note">No meetings yet.</div>`}
        </div>
      `);

      secondaryPanel.innerHTML = cardShell('AI Task Suggestions', 'Review extracted tasks before assignment', `
        <div class="grid-cards">
          ${(state.bootstrap.suggestions || []).map(item => `
            <article class="suggestion-card">
              <div class="task-head">
                <div>
                  <strong>${item.title}</strong>
                  <div class="muted">${item.description || ''}</div>
                </div>
                <span class="badge ${badgeClass(item.suggested_priority)}">${item.suggested_priority || 'low'}</span>
              </div>
              <div class="muted">AI confidence ${item.ai_confidence || '90%'} • Suggested assignee: ${item.suggested_assignee || 'Unassigned'} • Due ${item.suggested_due_date || 'Not specified'}</div>
              <div class="task-actions"><button data-review-suggestion="${item.id}">Review</button><button data-approve-suggestion="${item.id}">Approve</button><button data-reject-suggestion="${item.id}" style="color:var(--danger)">Reject</button></div>
            </article>
          `).join('') || `<div class="form-note">No pending AI tasks. Tasks extracted from your meetings will appear here for admin review.</div>`}
        </div>
      `);

      tertiaryPanel.innerHTML = cardShell('Team Task Overview', 'Member distribution and workload', `
        <div class="grid-cards">
          ${(state.bootstrap.team || []).map(member => `
            <article class="member-card" data-member="${member.name}">
              <div class="task-head"><div><strong>${member.name}</strong><div class="muted">${member.role}</div></div><span class="badge green">${member.percent}</span></div>
              <div class="muted">Assigned ${member.assigned} • In progress ${member.in_progress} • Completed ${member.completed}</div>
            </article>
          `).join('')}
        </div>
      `);
    } else {
      primaryPanel.innerHTML = cardShell('My Tasks Overview', 'Assigned tasks', `
        <div class="grid-cards">
          ${(state.bootstrap.tasks || []).map(t => taskCard(t)).join('') || '<div class="form-note">No tasks assigned yet.</div>'}
        </div>
      `);
      secondaryPanel.innerHTML = cardShell('Recent Meetings', 'Authorized meetings', `
        <div class="grid-cards">
          ${(state.bootstrap.meetings || []).slice(0, 3).map(m => `
            <article class="meeting-card"><strong>${m.title}</strong><div class="muted">${m.duration || '--'} • ${m.participants || ''}</div></article>
          `).join('')}
        </div>
      `);
      tertiaryPanel.innerHTML = cardShell('My Activity', 'Status summary', `<div class="form-note">You have ${(state.bootstrap.tasks || []).length} active tasks.</div>`);
    }
    return;
  }

  if (state.route === 'meeting-analysis') {
    const savedSrcType = state.analysisSourceType || 'youtube';
    const savedSrc = state.analysisSource || '';
    const savedLocalSrc = state.analysisLocalSource || '';
    const formExists = Boolean(document.getElementById('analysisSourceType'));

    if (!formExists) {
      primaryPanel.innerHTML = cardShell('Meeting Analysis', 'Analyze meetings without changing the core processing logic', `
        <div class="field-grid two-col">
          <label>Input source<select id="analysisSourceType"><option value="youtube"${savedSrcType === 'youtube' ? ' selected' : ''}>YouTube URL</option><option value="upload"${savedSrcType === 'upload' ? ' selected' : ''}>Upload Audio/Video</option><option value="localfile"${savedSrcType === 'localfile' ? ' selected' : ''}>Local File Path</option></select></label>
          <label>Language<select id="analysisLanguage"><option>english</option><option>hinglish</option></select></label>
          <label id="analysisTextLabel" style="display:${savedSrcType === 'youtube' ? 'grid' : 'none'}">YouTube URL<input id="analysisSource" type="text" value="${savedSrc}" placeholder="https://www.youtube.com/watch?v=..."></label>
          <label id="analysisLocalLabel" style="display:${savedSrcType === 'localfile' ? 'grid' : 'none'}">Local File Path<input id="analysisSourceLocal" type="text" value="${savedLocalSrc}" placeholder="C:/path/to/meeting.mp4"></label>
          <div id="analysisFileLabel" class="file-upload-wrap" style="display:${savedSrcType === 'upload' ? 'grid' : 'none'}">
            <span>Upload Audio/Video</span>
            <div class="file-upload-field">
              <input id="analysisFile" type="file" accept="audio/*,video/*,.mp3,.mp4,.wav,.m4a,.webm,.mkv,.avi,.mov">
              <button type="button" id="analysisFileBtn" class="file-upload-btn">Choose file</button>
              <span id="analysisFileName" class="file-upload-name empty">No file chosen</span>
            </div>
          </div>
          <label>Whisper model<select id="analysisWhisper"><option>small</option><option>base</option><option>medium</option><option>large</option></select></label>
          <label>Cookie file<input id="analysisCookiesFile" type="text" placeholder="Optional cookie file path"></label>
          <label>Browser cookies<input id="analysisCookiesBrowser" type="text" placeholder="chrome / edge / firefox"></label>
        </div>
        <div class="task-actions" style="margin-top:14px"><button id="runAnalysisBtn" class="primary-btn">Analyze Meeting</button></div>
        <div class="form-note" id="analysisState"></div>
      `);
      bindAnalysisFileInput();
    } else {
      syncAnalysisFormFromState();
    }

    if (isAnalysisRunning()) {
      const runBtn = document.getElementById('runAnalysisBtn');
      const analysisState = document.getElementById('analysisState');
      if (runBtn) {
        runBtn.disabled = true;
        runBtn.textContent = 'Analyzing...';
      }
      if (analysisState && state.analysisJob?.message) {
        updateAnalysisStateMessage(state.analysisJob.message);
      }
    }

    renderMeetingAnalysisSidePanels();
    return;
  }

  if (state.route === 'admin/tasks') {
    let tasks = state.bootstrap.all_tasks || state.bootstrap.tasks || [];
    if (state.filters.status && state.filters.status !== 'All') {
      tasks = tasks.filter(t => String(t.status).toLowerCase().includes(state.filters.status.toLowerCase()));
    }
    if (state.filters.priority && state.filters.priority !== 'All') {
      tasks = tasks.filter(t => String(t.priority || '').toLowerCase() === state.filters.priority.toLowerCase());
    }
    if (state.filters.member && state.filters.member !== 'All') {
      tasks = tasks.filter(t => String(t.assigned_to || t.assignee || '').toLowerCase().includes(state.filters.member.toLowerCase()));
    }
    const groups = {
      pending: tasks.filter(t => String(t.status).toLowerCase().includes('pending')),
      progress: tasks.filter(t => String(t.status).toLowerCase().includes('progress')),
      completed: tasks.filter(t => String(t.status).toLowerCase().includes('completed') || String(t.status).toLowerCase().includes('done')),
    };
    primaryPanel.innerHTML = cardShell('Task Management Board', 'Manage and track your team’s work', `
      <div class="grid-cards three">
        <div class="panel" style="padding:14px"><h4>PENDING (${groups.pending.length})</h4>${groups.pending.map(t => taskCard(t)).join('') || '<div class="form-note">No pending tasks</div>'}</div>
        <div class="panel" style="padding:14px"><h4>IN PROGRESS (${groups.progress.length})</h4>${groups.progress.map(t => taskCard(t)).join('') || '<div class="form-note">No tasks in progress</div>'}</div>
        <div class="panel" style="padding:14px"><h4>COMPLETED (${groups.completed.length})</h4>${groups.completed.map(t => taskCard(t)).join('') || '<div class="form-note">No completed tasks</div>'}</div>
      </div>
    `);
    secondaryPanel.innerHTML = cardShell('Filters', 'Refine task board', `
      <div class="field-grid">
        <label>Status
          <select id="filterStatus">
            <option ${state.filters.status === 'All' ? 'selected' : ''}>All</option>
            <option ${state.filters.status === 'Pending' ? 'selected' : ''}>Pending</option>
            <option ${state.filters.status === 'In Progress' ? 'selected' : ''}>In Progress</option>
            <option ${state.filters.status === 'Completed' ? 'selected' : ''}>Completed</option>
          </select>
        </label>
        <label>Priority
          <select id="filterPriority">
            <option ${state.filters.priority === 'All' ? 'selected' : ''}>All</option>
            <option ${state.filters.priority === 'High' ? 'selected' : ''}>High</option>
            <option ${state.filters.priority === 'Medium' ? 'selected' : ''}>Medium</option>
            <option ${state.filters.priority === 'Low' ? 'selected' : ''}>Low</option>
          </select>
        </label>
        <label>Team Member
          <select id="filterMember">
            <option ${state.filters.member === 'All' ? 'selected' : ''}>All</option>
            ${(state.bootstrap.team || []).map(m => `<option ${state.filters.member === m.name ? 'selected' : ''}>${m.name}</option>`).join('')}
          </select>
        </label>
      </div>
    `);
    tertiaryPanel.innerHTML = cardShell('Team Overview', 'Completion snapshot', `<div class="grid-cards">${(state.bootstrap.team || []).map(m => `<article class="member-card"><strong>${m.name}</strong><div class="muted">Pending ${Math.max(0, m.assigned - m.completed)}</div><div class="muted">In Progress ${m.in_progress}</div><div class="muted">Completed ${m.completed}</div></article>`).join('')}</div>`);
    return;
  }

  if (state.route === 'admin/task-suggestions') {
    primaryPanel.innerHTML = cardShell('AI Task Suggestions', 'Review and approve tasks extracted from your meetings.', `
      <div class="grid-cards">
        ${(state.bootstrap.suggestions || []).map(item => `
          <article class="suggestion-card">
            <div class="task-head">
              <div><strong>${item.title}</strong><div class="muted">${item.description || ''}</div></div>
              <span class="badge ${badgeClass(item.suggested_priority)}">${item.suggested_priority || 'low'}</span>
            </div>
            <div class="muted">Meeting: ${item.meeting_title || item.meeting_id} • Confidence: ${item.ai_confidence || '90%'} • Due: ${item.suggested_due_date || 'Not specified'}</div>
            <div class="task-actions"><button data-review-suggestion="${item.id}">Review</button><button data-approve-suggestion="${item.id}">Approve</button><button data-reject-suggestion="${item.id}">Reject</button></div>
          </article>
        `).join('') || '<div class="form-note">No pending AI tasks</div>'}
      </div>
    `);
    secondaryPanel.innerHTML = cardShell('Review Instructions', 'Click Review to inspect details', `<div class="form-note">Click "Review" on any task suggestion to open the edit & review modal. You can modify title, priority, assignee, and due date before approving.</div>`);
    tertiaryPanel.innerHTML = cardShell('Assignment Preview', 'Approve & assign workflow', `<div class="form-note">Admins can approve, edit, reject, and assign tasks directly to team members.</div>`);
    return;
  }

  if (state.route === 'my-tasks') {
    const tasks = state.bootstrap.tasks || [];
    const todo = tasks.filter(t => String(t.status).toLowerCase().includes('pending') || String(t.status).toLowerCase().includes('todo'));
    const prog = tasks.filter(t => String(t.status).toLowerCase().includes('progress'));
    const done = tasks.filter(t => String(t.status).toLowerCase().includes('completed') || String(t.status).toLowerCase().includes('done'));
    primaryPanel.innerHTML = cardShell('My Tasks', 'Tasks assigned only to you', `
      <div class="grid-cards three">
        <div class="panel" style="padding:14px"><h4>TO DO (${todo.length})</h4>${todo.map(t => taskCard(t)).join('') || '<div class="form-note">No pending tasks</div>'}</div>
        <div class="panel" style="padding:14px"><h4>IN PROGRESS (${prog.length})</h4>${prog.map(t => taskCard(t)).join('') || '<div class="form-note">No tasks in progress</div>'}</div>
        <div class="panel" style="padding:14px"><h4>COMPLETED (${done.length})</h4>${done.map(t => taskCard(t)).join('') || '<div class="form-note">No completed tasks</div>'}</div>
      </div>
    `);
    secondaryPanel.innerHTML = cardShell('Profile', 'Private member profile', `<div class="member-card"><strong>${state.user?.name || 'Member'}</strong><div class="muted">Role: Member</div><div class="muted">Can only see tasks assigned to ${state.user?.name || 'this user'}.</div></div>`);
    tertiaryPanel.innerHTML = cardShell('Meeting History', 'Authorized meetings only', `<div class="grid-cards">${(state.bootstrap.meetings || []).slice(0, 3).map(m => `<article class="meeting-card"><strong>${m.title}</strong><div class="muted">${m.duration || '--'} • ${m.participants || ''}</div></article>`).join('')}</div>`);
    return;
  }

  if (state.route === 'meeting-history' || state.route === 'my-meetings') {
    const meetings = state.bootstrap.meetings || [];
    const isAdmin = (state.user?.role || state.role) === 'admin';
    primaryPanel.innerHTML = cardShell('Meeting History & Transcripts', 'Processed sessions and extracted action items', `
      <div class="grid-cards">
        ${meetings.map(m => `
          <article class="meeting-card" data-meeting-id="${m.id || ''}">
            <div class="task-head">
              <div>
                <strong>${m.title}</strong>
                <div class="muted">${m.created_at ? new Date(m.created_at).toLocaleDateString() : ''} • Duration: ${m.duration || '--'} • Participants: ${m.participants || 'N/A'}</div>
              </div>
              <div class="task-actions" style="align-items:flex-start">
                <span class="badge orange">Processed</span>
                ${isAdmin ? `<button type="button" class="ghost-btn" data-delete-meeting="${m.id || ''}" style="color:var(--danger)">Delete</button>` : ''}
              </div>
            </div>
            <div class="muted"><strong>Summary:</strong></div>
            <div class="muted mono summary-block">${escapeHtml(m.summary || 'Summary ready')}</div>
            ${renderProjectDocuments(m, m.id || '')}
            <div class="muted"><strong>Action Items:</strong></div>
            <div class="muted mono" style="white-space:pre-wrap; background:rgba(0,0,0,0.2); padding:10px; border-radius:10px">${m.action_items || 'No action items recorded.'}</div>
          </article>
        `).join('') || '<div class="form-note">No meetings found in history.</div>'}
      </div>
    `);
    secondaryPanel.innerHTML = cardShell('Meeting Snapshot', 'Archive overview', `
      <div class="member-card"><strong>Total Meetings</strong><div class="value" style="font-size:1.8rem; font-weight:800; margin-top:6px">${meetings.length}</div></div>
      ${isAdmin ? '<div class="form-note" style="margin-top:12px">Admins can delete archived meetings from the list. Related AI suggestions are removed too.</div>' : ''}
    `);
    tertiaryPanel.innerHTML = cardShell('Quick Action', 'Analyze new meeting', `<div class="form-note"><button class="primary-btn" id="navAnalyzeBtn">Analyze New Meeting</button></div>`);
    return;
  }

  if (state.route === 'admin/team') {
    primaryPanel.innerHTML = cardShell('Team', 'Full team visibility', `<div class="grid-cards three">${(state.bootstrap.team || []).map(m => `<article class="member-card"><strong>${m.name}</strong><div class="muted">${m.role}</div><div class="muted">Pending ${Math.max(0, (m.assigned || 0) - (m.completed || 0))}</div></article>`).join('')}</div>`);
    secondaryPanel.innerHTML = cardShell('Team activity', 'Task distribution', `<div class="form-note">Click a member card to inspect their task distribution.</div>`);
    tertiaryPanel.innerHTML = cardShell('Stats', 'Team-wide snapshot', `<div class="form-note">Completion and overdue metrics are displayed in the KPI cards above.</div>`);
    return;
  }

  if (state.route === 'profile') {
    const u = state.user || {};
    primaryPanel.innerHTML = cardShell('User Profile', 'Account details and preferences', `
      <div class="member-card glow-card" style="padding:22px">
        <div class="task-head" style="align-items:center">
          <div class="avatar large-avatar" style="width:60px; height:60px; font-size:1.6rem; border-radius:18px; display:grid; place-items:center; background:linear-gradient(135deg,#f59e0b,#d97706); color:#fff">${u.avatar || 'U'}</div>
          <div>
            <h2 style="margin:0">${u.name || 'User'}</h2>
            <div class="muted">${u.username || ''} • <span class="badge orange">${(u.role || 'member').toUpperCase()}</span></div>
          </div>
        </div>
        <div class="field-grid two-col" style="margin-top:20px">
          <div><strong>User ID:</strong> <span class="muted">${u.id || 'u1'}</span></div>
          <div><strong>Role:</strong> <span class="muted">${u.role || 'member'}</span></div>
          <div><strong>Status:</strong> <span class="badge green">Active Session</span></div>
          <div><strong>Assigned Tasks:</strong> <span class="muted">${(state.bootstrap.tasks || []).length} active</span></div>
        </div>
      </div>
    `);
    secondaryPanel.innerHTML = cardShell('Active Tasks', 'Assigned tasks', `<div class="form-note">You currently have ${(state.bootstrap.tasks || []).length} tasks assigned.</div>`);
    tertiaryPanel.innerHTML = cardShell('Account Actions', 'Session management', `<div class="task-actions"><button class="ghost-btn" id="profileLogoutBtn">Sign Out</button></div>`);
    return;
  }

  if (state.route === 'settings') {
    primaryPanel.innerHTML = cardShell('Settings', 'Workspace preferences', `<div class="field-grid two-col"><label>Theme<select id="settingsThemeSelect"><option value="dark" ${state.theme === 'dark' ? 'selected' : ''}>Dark Brown</option><option value="light" ${state.theme === 'light' ? 'selected' : ''}>Cream Light</option></select></label><label>Role<select disabled><option>${state.role.toUpperCase()}</option></select></label></div>`);
    secondaryPanel.innerHTML = cardShell('Privacy', 'Role-based access', `<div class="form-note">Members only see their own tasks. Admins see the global board and task suggestions.</div>`);
    tertiaryPanel.innerHTML = cardShell('Session', 'Current login', `<div class="form-note">Signed in as ${state.user?.username || ''}</div>`);
    return;
  }

  primaryPanel.innerHTML = cardShell('Overview', 'Default workspace', `<div class="form-note">Select a section from the sidebar to continue.</div>`);
  secondaryPanel.innerHTML = cardShell('Shortcuts', 'Quick access', `<div class="form-note">Meeting analysis, task review, and member task views are available from the navigation.</div>`);
  tertiaryPanel.innerHTML = cardShell('Privacy', 'Role-based access', `<div class="form-note">Members only see their own tasks. Admins see the global board.</div>`);
}

async function bootstrap(options = {}) {
  const shouldRender = options.render !== false;
  // If no token but user is known (demo mode), try silent re-auth to get real token
  if (!state.token && state.user && state.user.username) {
    const demoKey = Object.keys(DEMO_ACCOUNTS).find(k => DEMO_ACCOUNTS[k].username === state.user.username);
    if (demoKey && !state._reauthing) {
      state._reauthing = true;
      try {
        const res = await fetch('/api/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(DEMO_ACCOUNTS[demoKey]),
        }).then(r => r.json());
        if (res && res.token) {
          state.token = res.token;
          state.demoMode = false;
          localStorage.setItem('transcriva_token', res.token);
        }
      } catch (_) { /* server down, skip */ }
      state._reauthing = false;
    }
  }

  if (!state.token) return false;
  try {
    const data = await api('/api/bootstrap');
    state.bootstrap = data;
    state.user = data.user;
    state.role = data.user.role;
    state.route = state.route || (state.role === 'admin' ? 'dashboard' : 'my-tasks');
    authScreen.classList.add('hidden');
    workspace.classList.remove('hidden');
    if (shouldRender) render();
    return true;
  } catch {
    if (state.user && state.user.username && DEMO_ACCOUNTS[Object.keys(DEMO_ACCOUNTS).find(key => DEMO_ACCOUNTS[key].username === state.user.username)]) {
      const demoKey = Object.keys(DEMO_ACCOUNTS).find(key => DEMO_ACCOUNTS[key].username === state.user.username);
      const offline = getOfflineDemoProfile(demoKey);
      state.bootstrap = offline;
      state.role = offline.user.role;
      state.route = state.route || (offline.user.role === 'admin' ? 'dashboard' : 'my-tasks');
      authScreen.classList.add('hidden');
      workspace.classList.remove('hidden');
      if (shouldRender) render();
      return true;
    }
    localStorage.removeItem('transcriva_token');
    state.token = '';
    return false;
  }
}

async function loginAsDemo(accountKey) {
  const demoAccount = DEMO_ACCOUNTS[accountKey];
  if (demoAccount) {
    try {
      const res = await api('/api/login', {
        method: 'POST',
        body: JSON.stringify(demoAccount),
      });
      if (res && res.token) {
        state.token = res.token;
        state.user = res.user;
        state.demoMode = false;
        localStorage.setItem('transcriva_token', res.token);
        const ok = await bootstrap();
        if (ok) return;
      }
    } catch (err) {
      console.warn('Backend login attempt failed, falling back to offline demo mode:', err);
    }
  }

  const offline = getOfflineDemoProfile(accountKey);
  state.token = '';
  state.user = offline.user;
  state.role = offline.user.role;
  state.bootstrap = offline;
  state.demoMode = true;
  state.route = offline.user.role === 'admin' ? 'dashboard' : 'my-tasks';
  authError.textContent = '';
  authScreen.classList.add('hidden');
  workspace.classList.remove('hidden');
  render();
  startPolling(); // Start real-time sync for demo users too
}

function openNewTaskModal() {
  const modal = document.getElementById('newTaskModal');
  if (modal) modal.classList.remove('hidden');
}

function closeNewTaskModal() {
  const modal = document.getElementById('newTaskModal');
  if (modal) modal.classList.add('hidden');
  const form = document.getElementById('newTaskForm');
  if (form) form.reset();
}

function normalizeAssigneeForSelect(name) {
  const raw = (name || 'Unassigned').trim();
  const lower = raw.toLowerCase();
  if (lower.includes('ayush')) return 'Ayush Gautam';
  if (lower.includes('maria')) return 'Maria';
  if (lower.includes('rahul')) return 'Rahul';
  if (lower.includes('anuja') || lower.includes('anujha')) return 'Anuja';
  return raw || 'Unassigned';
}

function openReviewModal(suggestionId) {
  const suggestions = state.bootstrap?.suggestions || [];
  const suggestion = suggestions.find(s => String(s.id) === String(suggestionId));
  if (!suggestion) return;
  document.getElementById('reviewSuggestionId').value = suggestion.id;
  document.getElementById('reviewTitleInput').value = suggestion.title || '';
  document.getElementById('reviewDescInput').value = suggestion.description || '';
  document.getElementById('reviewAssigneeInput').value = normalizeAssigneeForSelect(suggestion.suggested_assignee);
  document.getElementById('reviewPriorityInput').value = suggestion.suggested_priority || 'Medium';
  document.getElementById('reviewDueDateInput').value = suggestion.suggested_due_date || new Date().toISOString().slice(0, 10);
  document.getElementById('reviewMeetingTitleInput').value = suggestion.meeting_title || suggestion.meeting_id || 'Meeting Review';
  const errEl = document.getElementById('reviewSaveError');
  if (errEl) errEl.textContent = '';
  const modal = document.getElementById('reviewSuggestionModal');
  if (modal) modal.classList.remove('hidden');
}

function closeReviewModal() {
  const modal = document.getElementById('reviewSuggestionModal');
  if (modal) modal.classList.add('hidden');
  const form = document.getElementById('reviewSuggestionForm');
  if (form) form.reset();
  const errEl = document.getElementById('reviewSaveError');
  if (errEl) errEl.textContent = '';
  const submitBtn = document.getElementById('modalApproveSuggestionBtn');
  if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Approve & Assign'; }
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function isAnalysisRunning() {
  const job = state.analysisJob;
  return job && (job.status === 'running' || job.status === 'queued');
}

function renderAnalysisBanner() {
  const bar = document.getElementById('analysisStatusBar');
  if (!bar) return;
  const job = state.analysisJob;
  if (!job || job.status === 'idle') {
    bar.classList.add('hidden');
    bar.innerHTML = '';
    return;
  }

  bar.classList.remove('hidden');
  if (job.status === 'running' || job.status === 'queued') {
    bar.className = 'analysis-status-bar running';
    bar.innerHTML = `
      <div class="analysis-status-copy">
        <strong>Meeting analysis in progress</strong>
        <span>${job.message || 'Processing...'} — you can browse Task Management or other pages.</span>
      </div>
      <span class="analysis-status-spinner">⟳</span>
    `;
    return;
  }

  if (job.status === 'completed') {
    bar.className = 'analysis-status-bar success';
    bar.innerHTML = `
      <div class="analysis-status-copy">
        <strong>Analysis complete</strong>
        <span>${job.suggestions_added || 0} task suggestion(s) ready for review.</span>
      </div>
      <div class="task-actions">
        <button type="button" class="ghost-btn" id="analysisBannerDismissBtn">Dismiss</button>
        <button type="button" class="primary-btn" id="analysisBannerViewBtn">View Suggestions</button>
      </div>
    `;
    return;
  }

  bar.className = 'analysis-status-bar error';
  bar.innerHTML = `
    <div class="analysis-status-copy">
      <strong>Analysis failed</strong>
      <span>${job.error || job.message || 'Unknown error'}</span>
    </div>
    <button type="button" class="ghost-btn" id="analysisBannerDismissBtn">Dismiss</button>
  `;
}

async function finishAnalysisJob(result) {
  state.analysis = result;
  state.analysisChat = [];
  state.analysisJob = {
    jobId: state.analysisJob?.jobId,
    status: result.status || 'completed',
    message: result.message || 'Analysis complete',
    meeting: result.meeting,
    suggestions_added: result.suggestions_added || 0,
  };
  markPipelineDone();
  const analysisState = document.getElementById('analysisState');
  const runBtn = document.getElementById('runAnalysisBtn');
  if (analysisState) {
    analysisState.innerHTML = `<span style="color:#22c55e">✓ Analysis complete! ${result.suggestions_added || 0} task suggestion(s) prepared. Requirements and solution design documents are ready.</span>`;
  }
  if (runBtn) {
    runBtn.disabled = false;
    runBtn.textContent = 'Analyze Meeting';
  }
  renderAnalysisBanner();
  if (state.route === 'meeting-analysis') {
    renderMeetingAnalysisSidePanels();
    updateAnalysisStateMessage(`Analysis complete! ${result.suggestions_added || 0} task suggestion(s) ready.`);
  }
  await bootstrap({ render: false });
  softUiRefresh({ kpis: true, panels: false });
}

async function pollAnalysisJob(jobId) {
  while (isAnalysisRunning()) {
    try {
      const status = await api(`/api/analyze/status?job_id=${encodeURIComponent(jobId)}`);
      if (state.analysisJob) {
        state.analysisJob.status = status.status || state.analysisJob.status;
        state.analysisJob.message = status.message || state.analysisJob.message;
      }
      renderAnalysisBanner();
      updateAnalysisStateMessage(status.message);

      if (status.status === 'completed') {
        await finishAnalysisJob(status);
        return;
      }
      if (status.status === 'error') {
        state.analysisJob = {
          jobId,
          status: 'error',
          message: status.message,
          error: status.error || status.message,
        };
        renderAnalysisBanner();
        const runBtn = document.getElementById('runAnalysisBtn');
        if (runBtn) {
          runBtn.disabled = false;
          runBtn.textContent = 'Analyze Meeting';
        }
        updateAnalysisStateMessage(status.error || status.message, true);
        return;
      }
    } catch (err) {
      console.warn('Analysis status poll failed:', err);
    }
    await sleep(2000);
  }
}

function updateAnalysisStateMessage(message, isError = false) {
  const analysisState = document.getElementById('analysisState');
  if (!analysisState || !message) return;
  const color = isError ? '#ef4444' : '#f59e0b';
  analysisState.innerHTML = `<span style="color:${color}">${isError ? '✗' : '⚡'} ${message}</span>`;
}

async function runPipelineAnimation() {
  const steps = document.querySelectorAll('.pipeline-step');
  const delays = [0, 1200, 2400, 3800, 5400, 7200, 9000, 10800];
  steps.forEach((step, i) => {
    setTimeout(() => {
      step.style.background = 'rgba(245,158,11,0.08)';
      step.style.borderColor = 'rgba(245,158,11,0.3)';
      const icon = step.querySelector('.pipe-icon');
      const label = step.querySelector('span:last-child');
      if (icon) { icon.textContent = '⟳'; icon.style.color = '#f59e0b'; icon.style.animation = 'spin 0.8s linear infinite'; }
      if (label) label.style.color = '#f59e0b';
    }, delays[i]);
  });
}

function markPipelineDone() {
  const steps = document.querySelectorAll('.pipeline-step');
  steps.forEach(step => {
    step.style.background = 'rgba(34,197,94,0.07)';
    step.style.borderColor = 'rgba(34,197,94,0.3)';
    const icon = step.querySelector('.pipe-icon');
    const label = step.querySelector('span:last-child');
    if (icon) { icon.textContent = '✓'; icon.style.color = '#22c55e'; icon.style.animation = 'none'; }
    if (label) label.style.color = '#22c55e';
  });
}

async function analyzeMeeting() {
  const sourceTypeEl = document.getElementById('analysisSourceType');
  const sourceEl = document.getElementById('analysisSource');
  const sourceLocalEl = document.getElementById('analysisSourceLocal');
  const languageEl = document.getElementById('analysisLanguage');
  const cookiesFileEl = document.getElementById('analysisCookiesFile');
  const cookiesBrowserEl = document.getElementById('analysisCookiesBrowser');
  const fileInput = document.getElementById('analysisFile');
  const analysisState = document.getElementById('analysisState');
  const runBtn = document.getElementById('runAnalysisBtn');

  if (!sourceTypeEl || !analysisState) return;
  if (isAnalysisRunning()) {
    updateAnalysisStateMessage('An analysis is already running in the background.');
    renderAnalysisBanner();
    return;
  }

  const sourceType = sourceTypeEl.value; // 'youtube' | 'upload' | 'localfile'
  // Pick source based on selected type
  let source = '';
  if (sourceType === 'localfile') {
    source = sourceLocalEl ? sourceLocalEl.value.trim() : '';
  } else {
    source = sourceEl ? sourceEl.value.trim() : '';
  }
  const language = languageEl ? languageEl.value : 'english';
  const youtube_cookies_file = cookiesFileEl ? cookiesFileEl.value.trim() : '';
  const youtube_cookies_browser = cookiesBrowserEl ? cookiesBrowserEl.value.trim() : '';

  const selectedFile = (fileInput && fileInput.files.length) ? fileInput.files[0] : state.analysisFile;
  if (sourceType === 'upload' && !selectedFile) {
    analysisState.textContent = 'Please select a media file to upload.';
    return;
  }
  if (sourceType !== 'upload' && !source) {
    analysisState.textContent = sourceType === 'localfile'
      ? 'Please enter the local file path (e.g. C:/path/to/meeting.mp4).'
      : 'Please enter a valid YouTube URL.';
    return;
  }

  if (runBtn) { runBtn.disabled = true; runBtn.textContent = 'Analyzing...'; }
  state.analysisJob = {
    jobId: null,
    status: 'running',
    message: 'Starting analysis...',
  };
  renderAnalysisBanner();
  updateAnalysisStateMessage('AI pipeline running — you can switch pages while this completes.');
  runPipelineAnimation();

  try {
    const payload = { source, language, youtube_cookies_file, youtube_cookies_browser };
    if (sourceType === 'upload' && selectedFile) {
      const content = await fileToBase64(selectedFile);
      payload.file_name = selectedFile.name;
      payload.file_base64 = content;
    }

    const start = await api('/api/analyze', { method: 'POST', body: JSON.stringify(payload) });
    const jobId = start.job_id;
    if (!jobId) {
      throw new Error('Server did not return a job id.');
    }
    state.analysisJob = {
      jobId,
      status: start.status || 'running',
      message: start.message || 'Analysis running in background...',
    };
    renderAnalysisBanner();
    await pollAnalysisJob(jobId);
  } catch (error) {
    console.warn('Analysis start failed:', error);
    state.analysisJob = {
      status: 'error',
      message: error.message || 'Analysis failed',
      error: error.message || 'Analysis failed',
    };
    renderAnalysisBanner();
    if (runBtn) { runBtn.disabled = false; runBtn.textContent = 'Analyze Meeting'; }
    updateAnalysisStateMessage(error.message || 'Analysis failed', true);
  }
}

async function deleteMeeting(meetingId) {
  if (!meetingId) return;
  const meeting = (state.bootstrap?.meetings || []).find(m => String(m.id) === String(meetingId));
  const label = meeting?.title || 'this meeting';
  if (!window.confirm(`Delete "${label}" from archive? Related AI suggestions will also be removed.`)) return;

  try {
    await api('/api/meetings/delete', {
      method: 'POST',
      body: JSON.stringify({ meeting_id: meetingId }),
    });
    if (state.bootstrap?.meetings) {
      state.bootstrap.meetings = state.bootstrap.meetings.filter(m => String(m.id) !== String(meetingId));
    }
    if (state.bootstrap?.suggestions) {
      state.bootstrap.suggestions = state.bootstrap.suggestions.filter(s => String(s.meeting_id) !== String(meetingId));
    }
    await bootstrap({ render: false });
    softUiRefresh({ kpis: true, panels: true });
  } catch (err) {
    console.error('Meeting delete failed:', err);
    window.alert(err.message || 'Failed to delete meeting.');
  }
}

async function saveNewTask(form) {
  const title = document.getElementById('taskTitleInput').value.trim();
  const description = document.getElementById('taskDescInput').value.trim();
  const assignee = document.getElementById('taskAssigneeInput').value.trim() || 'Unassigned';
  const priority = document.getElementById('taskPriorityInput').value;
  const due_date = document.getElementById('taskDueDateInput').value || new Date().toISOString().slice(0, 10);
  const meeting_title = document.getElementById('taskMeetingTitleInput').value.trim() || 'Direct Task';
  const errEl = document.getElementById('newTaskError');
  const submitBtn = form.querySelector('button[type="submit"]');

  if (!title) {
    if (errEl) errEl.textContent = 'Task title is required.';
    return;
  }
  if (errEl) errEl.textContent = '';
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Saving...'; }

  try {
    const result = await api('/api/tasks/create', {
      method: 'POST',
      body: JSON.stringify({ title, description, assignee, priority, due_date, meeting_title }),
    });
    closeNewTaskModal();
    await bootstrap({ render: false });
    state.route = 'admin/tasks';
    navigateToRoute();
    const assignedName = result?.assigned_to || assignee;
    if (errEl) errEl.textContent = '';
    window.alert(`Task saved and assigned to ${assignedName}.`);
  } catch (err) {
    console.error('Task creation failed:', err);
    if (errEl) errEl.textContent = err.message || 'Failed to save task. Please try again.';
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Create Task'; }
  }
}

async function saveReviewSuggestion(form) {
  const id = document.getElementById('reviewSuggestionId').value;
  const title = document.getElementById('reviewTitleInput').value.trim();
  const description = document.getElementById('reviewDescInput').value.trim();
  const assignee = document.getElementById('reviewAssigneeInput').value.trim() || 'Unassigned';
  const priority = document.getElementById('reviewPriorityInput').value;
  const due_date = document.getElementById('reviewDueDateInput').value || new Date().toISOString().slice(0, 10);
  const meeting_title = document.getElementById('reviewMeetingTitleInput').value.trim() || 'Meeting Review';
  const errEl = document.getElementById('reviewSaveError');
  const submitBtn = form.querySelector('button[type="submit"]');

  if (!title) {
    if (errEl) errEl.textContent = 'Task title is required.';
    return;
  }
  if (errEl) errEl.textContent = '';
  if (submitBtn) { submitBtn.disabled = true; submitBtn.textContent = 'Saving...'; }

  try {
    const result = await api('/api/task-suggestions/approve', {
      method: 'POST',
      body: JSON.stringify({ id, title, description, assignee, priority, due_date, meeting_title }),
    });
    if (state.bootstrap?.suggestions) {
      state.bootstrap.suggestions = state.bootstrap.suggestions.filter(s => String(s.id) !== String(id));
    }
    closeReviewModal();
    await bootstrap({ render: false });
    state.route = 'admin/tasks';
    navigateToRoute();
    const assignedName = result?.assigned_to || assignee;
    window.alert(`Task saved and assigned to ${assignedName}. Check Task Management board.`);
  } catch (err) {
    console.error('Approve failed:', err);
    if (errEl) errEl.textContent = err.message || 'Failed to save task. Please try again.';
  } finally {
    if (submitBtn) { submitBtn.disabled = false; submitBtn.textContent = 'Approve & Assign'; }
  }
}

function attachEvents() {
  document.addEventListener('click', async (e) => {
    const demoCard = e.target.closest('[data-demo-login]');
    if (demoCard) {
      e.preventDefault();
      await loginAsDemo(demoCard.dataset.demoLogin);
      return;
    }

    if (e.target.closest('#newTaskBtn')) {
      openNewTaskModal();
      return;
    }

    if (e.target.closest('#closeNewTaskModal') || e.target.closest('#cancelNewTaskBtn')) {
      closeNewTaskModal();
      return;
    }

    if (e.target.closest('#closeReviewModal')) {
      closeReviewModal();
      return;
    }

    if (e.target.closest('#refreshBtn')) {
      await bootstrap({ render: false });
      softUiRefresh({ kpis: true, panels: true });
      return;
    }

    if (e.target.closest('#analysisFileBtn')) {
      e.preventDefault();
      document.getElementById('analysisFile')?.click();
      return;
    }

    if (e.target.closest('#navAnalyzeBtn')) {
      state.route = 'meeting-analysis';
      navigateToRoute();
      return;
    }

    if (e.target.closest('#profileLogoutBtn') || e.target.closest('#logoutBtn')) {
      try { await api('/api/logout', { method: 'GET' }); } catch { }
      state.token = '';
      state.user = null;
      state.bootstrap = null;
      state.demoMode = false;
      localStorage.removeItem('transcriva_token');
      workspace.classList.add('hidden');
      authScreen.classList.remove('hidden');
      authError.textContent = '';
      return;
    }

    const reviewBtn = e.target.closest('[data-review-suggestion]');
    if (reviewBtn) {
      openReviewModal(reviewBtn.dataset.reviewSuggestion);
      return;
    }

    const approveBtn = e.target.closest('[data-approve-suggestion]');
    if (approveBtn) {
      const sugId = approveBtn.dataset.approveSuggestion;
      openReviewModal(sugId);
      return;
    }

    const rejectBtn = e.target.closest('[data-reject-suggestion]');
    if (rejectBtn) {
      const sugId = rejectBtn.dataset.rejectSuggestion;
      await api('/api/task-suggestions/reject', { method: 'POST', body: JSON.stringify({ id: sugId }) });
      if (state.bootstrap && state.bootstrap.suggestions) {
        state.bootstrap.suggestions = state.bootstrap.suggestions.filter(item => String(item.id) !== String(sugId));
      }
      await bootstrap({ render: false });
      softUiRefresh({ kpis: true, panels: true });
      return;
    }

    const deleteMeetingBtn = e.target.closest('[data-delete-meeting]');
    if (deleteMeetingBtn) {
      await deleteMeeting(deleteMeetingBtn.dataset.deleteMeeting);
      return;
    }

    const downloadDocBtn = e.target.closest('[data-download-doc]');
    if (downloadDocBtn) {
      const card = downloadDocBtn.closest('[data-meeting-id]');
      const meetingId = card?.dataset.meetingId || state.analysis?.meeting?.id;
      handleDocumentDownload(meetingId, downloadDocBtn.dataset.downloadDoc);
      return;
    }

    if (e.target.closest('#modalRejectSuggestionBtn')) {
      const id = document.getElementById('reviewSuggestionId').value;
      if (id) {
        await api('/api/task-suggestions/reject', { method: 'POST', body: JSON.stringify({ id }) });
        closeReviewModal();
        await bootstrap({ render: false });
        softUiRefresh({ kpis: true, panels: true });
      }
      return;
    }

    if (e.target.closest('#modalApproveSuggestionBtn')) {
      const form = document.getElementById('reviewSuggestionForm');
      if (form) {
        e.preventDefault();
        await saveReviewSuggestion(form);
      }
      return;
    }

    if (e.target.id === 'runAnalysisBtn') {
      await analyzeMeeting();
      return;
    }

    if (e.target.closest('#analysisBannerDismissBtn')) {
      state.analysisJob = null;
      renderAnalysisBanner();
      return;
    }

    if (e.target.closest('#analysisBannerViewBtn')) {
      state.route = 'admin/task-suggestions';
      navigateToRoute();
      return;
    }

    const statusBtn = e.target.closest('button[data-action="status"]');
    if (statusBtn) {
      const card = e.target.closest('[data-task-id]');
      if (!card) return;
      await api('/api/tasks/update', { method: 'POST', body: JSON.stringify({ action: 'status', task_id: card.dataset.taskId, value: statusBtn.dataset.value }) });
      await bootstrap({ render: false });
      softUiRefresh({ kpis: true, panels: true });
      return;
    }
  });

  document.addEventListener('submit', async (e) => {
    const newTaskForm = e.target.closest?.('#newTaskForm') || (e.target.id === 'newTaskForm' ? e.target : null);
    if (newTaskForm) {
      e.preventDefault();
      await saveNewTask(newTaskForm);
      return;
    }

    const reviewForm = e.target.closest?.('#reviewSuggestionForm') || (e.target.id === 'reviewSuggestionForm' ? e.target : null);
    if (reviewForm) {
      e.preventDefault();
      await saveReviewSuggestion(reviewForm);
    }
  });

  nav.addEventListener('click', (e) => {
    const item = e.target.closest('.nav-item');
    if (!item) return;
    e.preventDefault();
    const target = item.dataset.route;
    if (state.role !== 'admin' && target.startsWith('admin/')) {
      state.route = 'my-tasks';
    } else {
      state.route = target;
    }
    navigateToRoute();
  });

  themeToggle.addEventListener('click', () => setTheme(state.theme === 'dark' ? 'light' : 'dark'));

  document.addEventListener('change', (e) => {
    if (e.target && e.target.id === 'analysisSourceType') {
      const textLabel = document.getElementById('analysisTextLabel');
      const fileLabel = document.getElementById('analysisFileLabel');
      const localLabel = document.getElementById('analysisLocalLabel');
      if (!textLabel || !fileLabel) return;
      const val = e.target.value;
      state.analysisSourceType = val; // persist selection
      if (val === 'upload') {
        textLabel.style.display = 'none';
        fileLabel.style.display = 'grid';
        if (localLabel) localLabel.style.display = 'none';
        bindAnalysisFileInput();
      } else if (val === 'localfile') {
        textLabel.style.display = 'none';
        fileLabel.style.display = 'none';
        if (localLabel) localLabel.style.display = 'grid';
      } else {
        textLabel.style.display = 'grid';
        fileLabel.style.display = 'none';
        if (localLabel) localLabel.style.display = 'none';
      }
    }
    if (e.target && e.target.id === 'analysisSource') state.analysisSource = e.target.value;
    if (e.target && e.target.id === 'analysisSourceLocal') state.analysisLocalSource = e.target.value;
    if (e.target && e.target.id === 'analysisFile') handleAnalysisFileSelected(e.target);

    if (e.target && (e.target.id === 'filterStatus' || e.target.id === 'filterPriority' || e.target.id === 'filterMember')) {
      state.filters.status = document.getElementById('filterStatus')?.value || 'All';
      state.filters.priority = document.getElementById('filterPriority')?.value || 'All';
      state.filters.member = document.getElementById('filterMember')?.value || 'All';
      renderMainPanels();
    }

    if (e.target && e.target.id === 'settingsThemeSelect') {
      setTheme(e.target.value);
    }
  });
}

function renderProfileCard() {
  const user = state.user || state.bootstrap?.user;
  if (!user) return;
  const avatarEl = document.querySelector('.sidebar .avatar');
  const nameEl = document.querySelector('.sidebar .profile-name');
  const roleEl = document.querySelector('.sidebar .profile-role');
  if (avatarEl) avatarEl.textContent = user.avatar || (user.name ? user.name[0].toUpperCase() : 'U');
  if (nameEl) nameEl.textContent = user.name || 'User';
  if (roleEl) roleEl.textContent = user.role ? (user.role.charAt(0).toUpperCase() + user.role.slice(1)) : 'Member';
}

function renderTaskButtonAccess() {
  const newTaskBtn = document.getElementById('newTaskBtn');
  if (newTaskBtn) {
    if (state.role === 'admin') {
      newTaskBtn.style.display = 'inline-flex';
    } else {
      newTaskBtn.style.display = 'none';
    }
  }
}

function navigateToRoute() {
  updateNavActive();
  renderKpis();
  renderAnalysisBanner();
  renderMainPanels();
}

function render(full = true) {
  renderProfileCard();
  renderTaskButtonAccess();
  if (full || !nav.querySelector('.nav-item')) {
    renderNav();
  } else {
    updateNavActive();
  }
  renderKpis();
  renderAnalysisBanner();
  renderMainPanels();
}

let _pollInterval = null;

function startPolling() {
  if (_pollInterval) clearInterval(_pollInterval);
  _pollInterval = setInterval(async () => {
    if (!state.user || document.hidden) return;
    try {
      const prevTasks = JSON.stringify(state.bootstrap?.all_tasks || state.bootstrap?.tasks || []);
      const prevSuggestions = JSON.stringify(state.bootstrap?.suggestions || []);
      await bootstrap({ render: false });
      const nextTasks = JSON.stringify(state.bootstrap?.all_tasks || state.bootstrap?.tasks || []);
      const nextSuggestions = JSON.stringify(state.bootstrap?.suggestions || []);
      const dataChanged = nextTasks !== prevTasks || nextSuggestions !== prevSuggestions;
      if (dataChanged) {
        softUiRefresh({ kpis: true, panels: false });
        if (!isAnalysisRunning() && state.route === 'meeting-analysis') {
          renderMeetingAnalysisSidePanels();
        }
      }
    } catch (_) { /* silent - keep polling */ }
  }, 4000);
}

async function init() {
  setTheme(state.theme);
  attachEvents();
  if (state.token) {
    const success = await bootstrap();
    if (success) {
      startPolling();
      return;
    }
  }
  authScreen.classList.remove('hidden');
  workspace.classList.add('hidden');
}

function fileToBase64(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read file.'));
    reader.readAsDataURL(file);
  });
}

init();
