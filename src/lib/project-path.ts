const projectIdPattern = /^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;

export function isProjectId(value: unknown): value is string {
  return typeof value === 'string' && value.length === 36 && projectIdPattern.test(value);
}

export function projectPath(id: string): `/projects/${string}` {
  return `/projects/${id}`;
}

export function projectEditPath(id: string): `/projects/${string}?edit=1#project-details` {
  return `${projectPath(id)}?edit=1#project-details`;
}

export function isSavedProjectPath(value: string): value is ReturnType<typeof projectPath> {
  return value.startsWith('/projects/') && isProjectId(value.slice('/projects/'.length));
}
