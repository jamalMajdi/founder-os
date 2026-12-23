import React, { createContext, useContext, useReducer, useEffect } from 'react';
import {
  loadData, saveData, generateId, hasCircularDependency,
  validateTaskCompletion, LEAD_STAGE_LABELS, applyTaskUpdate, addActivity,
  DEFAULT_TASKS,
} from '../data/store';

const AppContext = createContext(null);

const reducer = (state, action) => {
  switch (action.type) {
    case 'SET_DATA':
      return { ...state, ...action.payload };

    case 'ADD_TASK': {
      const task = {
        id: generateId(),
        title: '',
        description: '',
        phase: '',
        category: '',
        priority: 'medium',
        status: 'not_started',
        assignee: '',
        startDate: '',
        dueDate: '',
        dependencies: [],
        completionCriteria: '',
        expectedDeliverable: '',
        expectedEvidence: '',
        steps: [],
        completedSteps: [],
        notes: '',
        completionDate: '',
        completionNotes: '',
        completionEvidence: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...action.payload,
      };
      const tasks = [...state.tasks, task];
      const activities = addActivity(state.activities, 'task_added', `مهمة جديدة: ${task.title}`);
      return { ...state, tasks, activities };
    }

    case 'LOAD_DEFAULT_TASKS': {
      const existingIds = new Set(state.tasks.map(task => task.id));
      const now = new Date().toISOString();
      const starterTasks = DEFAULT_TASKS
        .filter(task => !existingIds.has(task.id))
        .map(task => ({
          ...task,
          steps: (task.steps || []).map(step => String(step)),
          completedSteps: [],
          expectedDeliverable: task.expectedEvidence || '',
          createdAt: now,
          updatedAt: now,
        }));
      if (starterTasks.length === 0) return state;
      const activities = addActivity(
        state.activities,
        'tasks_loaded',
        `تم تحميل خطة التأسيس الجاهزة (${starterTasks.length} مهام)`,
      );
      return { ...state, tasks: [...state.tasks, ...starterTasks], activities };
    }

    case 'UPDATE_TASK': {
      const existingTask = state.tasks.find(t => t.id === action.payload.id);
      // Completion gate: dependency enforcement + mandatory evidence / override justification
      const check = validateTaskCompletion(existingTask, action.payload, state.tasks);
      if (!check.ok) {
        if (check.reason === 'unmet_deps') {
          const tasks = state.tasks.map(t =>
            t.id === action.payload.id ? { ...t, blockedBy: check.unmet.map(u => u.id) } : t
          );
          return { ...state, tasks, _dependencyBlocked: check.unmet.map(u => ({ id: u.id, title: u.title })) };
        }
        // missing_evidence / missing_override — UI validates first; this is the safety net.
        return state;
      }
      // Circular dependency check when setting dependencies
      if (action.payload.dependencies) {
        if (hasCircularDependency(action.payload.id, action.payload.dependencies, state.tasks)) {
          return state; // silently reject circular deps
        }
      }
      const result = applyTaskUpdate(state.tasks, state.activities, existingTask, action.payload);
      return { ...state, tasks: result.tasks, activities: result.activities };
    }

    case 'DELETE_TASK': {
      const deleted = state.tasks.find(t => t.id === action.payload);
      const tasks = state.tasks.filter(t => t.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'task_deleted', `حذف مهمة: ${deleted.title}`)
        : state.activities;
      return { ...state, tasks, activities };
    }

    case 'ADD_MEMBER': {
      const member = {
        id: generateId(),
        fullName: '',
        email: '',
        phone: '',
        position: '',
        skills: [],
        experienceLevel: '',
        portfolioUrl: '',
        githubUrl: '',
        linkedinUrl: '',
        availability: '',
        responsibilities: [],
        workload: '',
        joiningDate: '',
        status: 'active',
        notes: '',
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const teamMembers = [...state.teamMembers, member];
      const activities = addActivity(state.activities, 'member_added', `عضو جديد: ${member.fullName}`);
      return { ...state, teamMembers, activities };
    }

    case 'UPDATE_MEMBER': {
      const teamMembers = state.teamMembers.map(m =>
        m.id === action.payload.id ? { ...m, ...action.payload } : m
      );
      return { ...state, teamMembers };
    }

    case 'DELETE_MEMBER': {
      const deleted = state.teamMembers.find(m => m.id === action.payload);
      const teamMembers = state.teamMembers.filter(m => m.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'member_deleted', `حذف عضو: ${deleted.fullName}`)
        : state.activities;
      return { ...state, teamMembers, activities };
    }

    case 'ADD_LEAD': {
      const lead = {
        id: generateId(),
        businessName: '',
        industry: '',
        location: '',
        website: '',
        socialLinks: '',
        contactPerson: '',
        contactEmail: '',
        contactPhone: '',
        businessProblem: '',
        potentialSolution: '',
        estimatedValue: '',
        source: '',
        assignedTo: '',
        stage: 'new',
        lastContactDate: '',
        nextFollowUp: '',
        notes: '',
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const leads = [...state.leads, lead];
      const activities = addActivity(state.activities, 'lead_added', `عميل محتمل: ${lead.businessName}`);
      return { ...state, leads, activities };
    }

    case 'UPDATE_LEAD': {
      const prev = state.leads.find(l => l.id === action.payload.id);
      const stageChanged = prev && action.payload.stage && action.payload.stage !== prev.stage;
      let leads = state.leads.map(l =>
        l.id === action.payload.id ? { ...l, ...action.payload } : l
      );
      let activities = state.activities;
      if (stageChanged) {
        // Preserve communication/pipeline history on the record itself
        const entry = {
          id: generateId(),
          date: new Date().toISOString(),
          from: prev.stage,
          to: action.payload.stage,
          note: String(action.payload.stageNote || '').slice(0, 300),
        };
        leads = leads.map(l =>
          l.id === action.payload.id
            ? { ...l, history: [entry, ...(l.history || [])].slice(0, 50) }
            : l
        );
        const label = LEAD_STAGE_LABELS[action.payload.stage] || action.payload.stage;
        activities = addActivity(
          state.activities,
          'lead_stage_changed',
          `${prev.businessName || 'عميل محتمل'}: ${label}`,
        );
      }
      return { ...state, leads, activities };
    }

    case 'DELETE_LEAD': {
      const deleted = state.leads.find(l => l.id === action.payload);
      const leads = state.leads.filter(l => l.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'lead_deleted', `حذف عميل محتمل: ${deleted.businessName}`)
        : state.activities;
      return { ...state, leads, activities };
    }

    case 'ADD_PROJECT': {
      const project = {
        id: generateId(),
        name: '',
        client: '',
        type: 'demo', // demo or client
        description: '',
        scope: '',
        teamMembers: [],
        projectManager: '',
        startDate: '',
        deadline: '',
        budget: '',
        paymentStatus: '',
        phase: 'discovery',
        tasks: [],
        deliverables: [],
        risks: [],
        technologies: [],
        status: 'active',
        images: [],
        notes: '',
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const projects = [...state.projects, project];
      const activities = addActivity(state.activities, 'project_added', `مشروع جديد: ${project.name}`);
      return { ...state, projects, activities };
    }

    case 'UPDATE_PROJECT': {
      const projects = state.projects.map(p =>
        p.id === action.payload.id ? { ...p, ...action.payload } : p
      );
      return { ...state, projects };
    }

    case 'DELETE_PROJECT': {
      const deleted = state.projects.find(p => p.id === action.payload);
      const projects = state.projects.filter(p => p.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'project_deleted', `حذف مشروع: ${deleted.name}`)
        : state.activities;
      return { ...state, projects, activities };
    }

    case 'ADD_CONTENT_IDEA': {
      const idea = {
        id: generateId(),
        title: '',
        category: '',
        platform: '',
        targetAudience: '',
        mainMessage: '',
        hook: '',
        script: '',
        callToAction: '',
        stage: 'idea',
        assignedTo: '',
        publishDate: '',
        publishUrl: '',
        views: 0,
        engagement: 0,
        notes: '',
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const contentIdeas = [...state.contentIdeas, idea];
      return { ...state, contentIdeas };
    }

    case 'UPDATE_CONTENT_IDEA': {
      const contentIdeas = state.contentIdeas.map(c =>
        c.id === action.payload.id ? { ...c, ...action.payload } : c
      );
      let activities = state.activities;
      if (action.payload.stage === 'published') {
        activities = addActivity(activities, 'content_published', `تم نشر محتوى: ${action.payload.title}`);
      }
      return { ...state, contentIdeas, activities };
    }

    case 'DELETE_CONTENT_IDEA': {
      const deleted = state.contentIdeas.find(c => c.id === action.payload);
      const contentIdeas = state.contentIdeas.filter(c => c.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'content_deleted', `حذف محتوى: ${deleted.title}`)
        : state.activities;
      return { ...state, contentIdeas, activities };
    }

    case 'ADD_DECISION': {
      const decision = {
        id: generateId(),
        title: '',
        description: '',
        date: new Date().toISOString().split('T')[0],
        owner: '',
        reasoning: '',
        status: 'approved',
        relatedModules: [],
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const decisions = [...state.decisions, decision];
      const newActs = addActivity(state.activities, 'decision_made', `قرار: ${decision.title}`);
      return { ...state, decisions, activities: newActs };
    }

    case 'UPDATE_DECISION': {
      const decisions = state.decisions.map(d =>
        d.id === action.payload.id ? { ...d, ...action.payload } : d
      );
      return { ...state, decisions };
    }

    case 'DELETE_DECISION': {
      const deleted = state.decisions.find(d => d.id === action.payload);
      const decisions = state.decisions.filter(d => d.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'decision_deleted', `حذف قرار: ${deleted.title}`)
        : state.activities;
      return { ...state, decisions, activities };
    }

    case 'ADD_MILESTONE': {
      const milestone = {
        id: generateId(),
        title: '',
        description: '',
        completionRequirements: '',
        relatedTasks: [],
        status: 'pending',
        completionDate: '',
        evidence: '',
        ...action.payload,
      };
      const milestones = [...state.milestones, milestone];
      return { ...state, milestones };
    }

    case 'UPDATE_MILESTONE': {
      const milestones = state.milestones.map(m =>
        m.id === action.payload.id ? { ...m, ...action.payload } : m
      );
      let activities = state.activities;
      if (action.payload.status === 'completed') {
        const ms = milestones.find(m => m.id === action.payload.id);
        if (ms) activities = addActivity(activities, 'milestone_completed', `إنجاز: ${ms.title}`);
      }
      return { ...state, milestones, activities };
    }

    case 'ADD_DOCUMENT': {
      const doc = {
        id: generateId(),
        title: '',
        category: '',
        content: '',
        template: '',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        ...action.payload,
      };
      const documents = [...state.documents, doc];
      const activities = addActivity(state.activities, 'document_added', `وثيقة جديدة: ${doc.title}`);
      return { ...state, documents, activities };
    }

    case 'UPDATE_DOCUMENT': {
      const documents = state.documents.map(d =>
        d.id === action.payload.id ? { ...d, ...action.payload, updatedAt: new Date().toISOString() } : d
      );
      return { ...state, documents };
    }

    case 'DELETE_DOCUMENT': {
      const deleted = state.documents.find(d => d.id === action.payload);
      const documents = state.documents.filter(d => d.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'document_deleted', `حذف وثيقة: ${deleted.title}`)
        : state.activities;
      return { ...state, documents, activities };
    }

    case 'ADD_FINANCIAL_RECORD': {
      const record = {
        id: generateId(),
        type: 'expense', // expense or revenue
        category: '',
        description: '',
        amount: 0,
        date: new Date().toISOString().split('T')[0],
        projectId: '',
        notes: '',
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const financialRecords = [...state.financialRecords, record];
      return { ...state, financialRecords };
    }

    case 'UPDATE_FINANCIAL_RECORD': {
      const financialRecords = state.financialRecords.map(r =>
        r.id === action.payload.id ? { ...r, ...action.payload } : r
      );
      return { ...state, financialRecords };
    }

    case 'DELETE_FINANCIAL_RECORD': {
      const deleted = state.financialRecords.find(r => r.id === action.payload);
      const financialRecords = state.financialRecords.filter(r => r.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'financial_deleted', `حذف سجل مالي: ${deleted.description}`)
        : state.activities;
      return { ...state, financialRecords, activities };
    }

    case 'ADD_MEETING': {
      const meeting = {
        id: generateId(),
        title: '',
        date: '',
        attendees: [],
        leadId: '',
        clientNeeds: '',
        discussedSolutions: '',
        objections: '',
        nextSteps: '',
        followUpDate: '',
        notes: '',
        createdAt: new Date().toISOString(),
        ...action.payload,
      };
      const meetings = [...state.meetings, meeting];
      const activities = addActivity(state.activities, 'meeting_added', `اجتماع: ${meeting.title}`);
      return { ...state, meetings, activities };
    }

    case 'UPDATE_MEETING': {
      const meetings = state.meetings.map(m =>
        m.id === action.payload.id ? { ...m, ...action.payload } : m
      );
      return { ...state, meetings };
    }

    case 'DELETE_MEETING': {
      const deleted = state.meetings.find(m => m.id === action.payload);
      const meetings = state.meetings.filter(m => m.id !== action.payload);
      const activities = deleted
        ? addActivity(state.activities, 'meeting_deleted', `حذف اجتماع: ${deleted.title}`)
        : state.activities;
      return { ...state, meetings, activities };
    }

    case 'UPDATE_SETTINGS': {
      return { ...state, settings: { ...(state.settings || {}), ...action.payload } };
    }

    case 'ADD_ACTIVITY': {
      const activity = {
        id: generateId(),
        type: action.payload.type,
        message: action.payload.message,
        date: new Date().toISOString(),
      };
      return { ...state, activities: [activity, ...state.activities].slice(0, 100) };
    }

    case 'UPDATE_SERVICES': {
      return { ...state, services: action.payload };
    }

    case 'UPDATE_NAMING_CANDIDATES': {
      return { ...state, namingCandidates: action.payload };
    }

    case 'UPDATE_DIGITAL_PRESENCE': {
      return { ...state, digitalPresence: action.payload };
    }

    default:
      return state;
  }
};

export const AppProvider = ({ children }) => {
  const [state, dispatch] = useReducer(reducer, null, () => loadData());

  useEffect(() => {
    saveData(state);
  }, [state]);

  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be inside AppProvider');
  return ctx;
};
