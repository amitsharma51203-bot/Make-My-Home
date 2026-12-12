import { createDuplexVillaTemplate } from '../data/catalogs';
import { HomeProject } from '../types/home';

export interface SavedProjectRecord {
  id: string;
  name: string;
  createdAt: number;
  updatedAt: number;
  project: HomeProject;
}

const PROJECTS_STORAGE_KEY = 'archstudio_3d_projects_v2';
const LEGACY_STORAGE_KEY = 'archstudio_3d_project_v1';

function makeProjectId(): string {
  return `proj_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
}

function persistRecords(records: SavedProjectRecord[]): void {
  try {
    localStorage.setItem(PROJECTS_STORAGE_KEY, JSON.stringify(records));
  } catch {
    // ignore storage quota errors
  }
}

export function loadSavedProjects(): SavedProjectRecord[] {
  try {
    const raw = localStorage.getItem(PROJECTS_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedProjectRecord[];
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
          .filter((r) => r && r.id && r.project && Array.isArray(r.project.walls))
          .sort((a, b) => b.updatedAt - a.updatedAt);
      }
    }

    // Migrate legacy single-project storage if present
    const legacyRaw = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacyRaw) {
      const legacyProj = JSON.parse(legacyRaw) as HomeProject;
      if (legacyProj && Array.isArray(legacyProj.walls) && legacyProj.ceiling) {
        const now = Date.now();
        const migrated: SavedProjectRecord = {
          id: makeProjectId(),
          name: legacyProj.name || 'My Home Design',
          createdAt: now,
          updatedAt: now,
          project: legacyProj,
        };
        persistRecords([migrated]);
        return [migrated];
      }
    }
  } catch {
    // ignore corrupted storage
  }

  const starter = createDuplexVillaTemplate();
  const now = Date.now();
  const initial: SavedProjectRecord = {
    id: makeProjectId(),
    name: starter.name,
    createdAt: now,
    updatedAt: now,
    project: starter,
  };
  persistRecords([initial]);
  return [initial];
}

export function saveProjectRecord(id: string, project: HomeProject): SavedProjectRecord[] {
  const existing = loadSavedProjects();
  const now = Date.now();
  const idx = existing.findIndex((r) => r.id === id);
  const cleanName = project.name.trim() || 'Untitled Home';
  const normalizedProject: HomeProject = { ...project, name: cleanName };

  let next: SavedProjectRecord[];
  if (idx >= 0) {
    next = existing.map((r) =>
      r.id === id
        ? { ...r, name: cleanName, updatedAt: now, project: normalizedProject }
        : r
    );
  } else {
    next = [
      {
        id,
        name: cleanName,
        createdAt: now,
        updatedAt: now,
        project: normalizedProject,
      },
      ...existing,
    ];
  }
  next.sort((a, b) => b.updatedAt - a.updatedAt);
  persistRecords(next);
  return next;
}

export function createProjectRecord(project: HomeProject): {
  record: SavedProjectRecord;
  records: SavedProjectRecord[];
} {
  const existing = loadSavedProjects();
  const now = Date.now();
  const cleanName = project.name.trim() || `Home Project ${existing.length + 1}`;
  const record: SavedProjectRecord = {
    id: makeProjectId(),
    name: cleanName,
    createdAt: now,
    updatedAt: now,
    project: { ...project, name: cleanName },
  };
  const next = [record, ...existing];
  persistRecords(next);
  return { record, records: next };
}

export function duplicateProjectRecord(id: string): SavedProjectRecord[] {
  const existing = loadSavedProjects();
  const target = existing.find((r) => r.id === id);
  if (!target) return existing;
  const now = Date.now();
  const copyName = `${target.name} Copy`;
  const clonedProject: HomeProject = JSON.parse(JSON.stringify(target.project));
  clonedProject.name = copyName;
  const copy: SavedProjectRecord = {
    id: makeProjectId(),
    name: copyName,
    createdAt: now,
    updatedAt: now,
    project: clonedProject,
  };
  const next = [copy, ...existing];
  persistRecords(next);
  return next;
}

export function deleteProjectRecord(id: string): SavedProjectRecord[] {
  const existing = loadSavedProjects();
  const next = existing.filter((r) => r.id !== id);
  persistRecords(next);
  return next;
}
