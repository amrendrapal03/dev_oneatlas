import { Project, ApiResponse } from "@/types";

const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001/api/v1";

export async function getProjects(orgId: string, token: string): Promise<Project[]> {
  const res = await fetch(`${API_URL}/orgs/${orgId}/projects`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("Failed to fetch projects");
  const data = await res.json();
  
  // Handle both flat arrays and paginated { data: Project[], meta: ... } response shapes
  if (Array.isArray(data.data)) {
    return data.data;
  } else if (data.data && Array.isArray(data.data.data)) {
    return data.data.data;
  }
  
  return [];
}

// POST create project
export async function createProject(
  orgId: string,
  token: string,
  payload: Pick<Project, "name" | "description" | "prompt" | "type">
): Promise<Project> {
  const res = await fetch(`${API_URL}/orgs/${orgId}/projects`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error("Failed to create project");
  const data: ApiResponse<Project> = await res.json();
  return data.data;
}

// DELETE project
export async function deleteProject(orgId: string, projectId: string, token: string): Promise<void> {
  const res = await fetch(`${API_URL}/orgs/${orgId}/projects/${projectId}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (!res.ok) throw new Error("Failed to delete project");
}