/** Admin-side Recorded Classes endpoints (role `admin` or `sub admin`). */
import { supabase } from "@/lib/supabaseClient";
import { rcRequest, RecordedClassError } from "./client";

const BASE = "/admin/recorded-classes";
const id = encodeURIComponent;
const post = (path, body) => rcRequest(`${BASE}${path}`, { method: "POST", body });
const put = (path, body) => rcRequest(`${BASE}${path}`, { method: "PUT", body });
const patch = (path, body) => rcRequest(`${BASE}${path}`, { method: "PATCH", body });
const remove = (path) => rcRequest(`${BASE}${path}`, { method: "DELETE" });

const sectionPath = (classId, sectionId) => `/${id(classId)}/sections/${id(sectionId)}`;

export const adminClassesApi = {
  listCategories: () => rcRequest(`${BASE}/categories`),
  createCategory: (name) => post("/categories", { name }),
  updateCategory: (categoryId, changes) => put(`/categories/${id(categoryId)}`, changes),
  deleteCategory: (categoryId) => remove(`/categories/${id(categoryId)}`),

  createUploadUrl: (body) => post("/upload-url", body),
  refreshUploadUrl: (kind, path) => post("/upload-url/refresh", { kind, path }),

  list: (params) => rcRequest(BASE, { params }),
  get: (classId) => rcRequest(`${BASE}/${id(classId)}`),
  create: (body) => post("", body),
  update: (classId, changes) => put(`/${id(classId)}`, changes),
  setStatus: (classId, status) => patch(`/${id(classId)}/status`, { status }),
  remove: (classId) => remove(`/${id(classId)}`),

  createSection: (classId, body) => post(`/${id(classId)}/sections`, body),
  updateSection: (classId, sectionId, changes) => put(sectionPath(classId, sectionId), changes),
  deleteSection: (classId, sectionId) => remove(sectionPath(classId, sectionId)),
  reorderSections: (classId, ids) => patch(`/${id(classId)}/sections/reorder`, { ids }),

  createLesson: (classId, sectionId, body) => post(`${sectionPath(classId, sectionId)}/lessons`, body),
  updateLesson: (classId, sectionId, lessonId, changes) =>
    put(`${sectionPath(classId, sectionId)}/lessons/${id(lessonId)}`, changes),
  deleteLesson: (classId, sectionId, lessonId) =>
    remove(`${sectionPath(classId, sectionId)}/lessons/${id(lessonId)}`),
  reorderLessons: (classId, sectionId, ids) =>
    patch(`${sectionPath(classId, sectionId)}/lessons/reorder`, { ids }),

  purchases: (params) => rcRequest(`${BASE}/purchases`, { params }),

  analytics: (classId) => rcRequest(`${BASE}/${id(classId)}/analytics`),
  students: (classId, params) => rcRequest(`${BASE}/${id(classId)}/students`, { params }),
  student: (classId, userId) => rcRequest(`${BASE}/${id(classId)}/students/${id(userId)}`),
  grantAccess: (classId, userId, accessDays) =>
    post(`/${id(classId)}/enroll-user`, { user_id: userId, action: "grant", access_days: accessDays }),
  revokeAccess: (classId, userId) =>
    post(`/${id(classId)}/enroll-user`, { user_id: userId, action: "revoke" }),
};

/**
 * Find one account by its exact email, for the "Grant access" dialog.
 * The backend has no "list users" endpoint, so this reads the `users` table the panel already uses.
 */
export async function findUserByEmail(email) {
  const failed = () => new RecordedClassError("Could not look up this user. Please try again.");
  const { data, error } = await supabase
    .from("users")
    .select("id, email, first_name, last_name")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  if (error) throw failed();
  return data;
}
