import {
  PROJECT_STORAGE_KEY,
  ProjectAnalysisSchema,
  type ProjectAnalysis,
} from "@briefready/shared";

export function loadStoredProject(): ProjectAnalysis | null {
  try {
    const raw = window.localStorage.getItem(PROJECT_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    const result = ProjectAnalysisSchema.safeParse(parsed);
    if (!result.success) {
      window.localStorage.removeItem(PROJECT_STORAGE_KEY);
      return null;
    }
    return result.data;
  } catch {
    return null;
  }
}

export function saveStoredProject(project: ProjectAnalysis | null): void {
  try {
    if (!project) {
      window.localStorage.removeItem(PROJECT_STORAGE_KEY);
      return;
    }
    window.localStorage.setItem(PROJECT_STORAGE_KEY, JSON.stringify(project));
  } catch {
    // Ignore storage quota errors gracefully
  }
}
