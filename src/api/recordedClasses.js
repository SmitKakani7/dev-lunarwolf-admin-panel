import axiosInstance from "@/lib/axiosInstance";
import { toApiError } from "@/routes/recorded-classes/model";

const BASE = "/admin/recorded-classes";
const id = encodeURIComponent;

async function send(method, path, { data, params } = {}) {
  try {
    const query = params && Object.fromEntries(
      Object.entries(params).filter(([, value]) => value !== undefined && value !== null && value !== "")
    );
    const response = await axiosInstance.request({ method, url: BASE + path, data, params: query });
    return response.data;
  } catch (error) {
    throw toApiError(error);
  }
}

const toData = (body) => body?.data ?? null;

function toList(body) {
  const items = Array.isArray(body?.data) ? body.data : [];
  return { items, total: body?.meta?.total ?? items.length, pages: body?.meta?.pages ?? 1 };
}

// Categories
export const getCategories = async () => toList(await send("get", "/categories")).items;
export const createCategory = async (data) => toData(await send("post", "/categories", { data }));
export const updateCategory = async (categoryId, data) => toData(await send("put", `/categories/${id(categoryId)}`, { data }));
export const deleteCategory = (categoryId) => send("delete", `/categories/${id(categoryId)}`);

// Classes
export const getClasses = async (params) => toList(await send("get", "", { params }));
export const getClass = async (classId) => toData(await send("get", `/${id(classId)}`));
export const createClass = async (data) => toData(await send("post", "", { data }));
export const updateClass = async (classId, data) => toData(await send("put", `/${id(classId)}`, { data }));
export const updateClassStatus = async (classId, status) => toData(await send("patch", `/${id(classId)}/status`, { data: { status } }));
export const deleteClass = (classId) => send("delete", `/${id(classId)}`);

// Sections. Reordering sends every id in the new order.
const sections = (classId) => `/${id(classId)}/sections`;
export const createSection = (classId, data) => send("post", sections(classId), { data });
export const updateSection = (classId, sectionId, data) => send("put", `${sections(classId)}/${id(sectionId)}`, { data });
export const deleteSection = (classId, sectionId) => send("delete", `${sections(classId)}/${id(sectionId)}`);
export const reorderSections = (classId, ids) => send("patch", `${sections(classId)}/reorder`, { data: { ids } });

// Lessons
const lessons = (classId, sectionId) => `${sections(classId)}/${id(sectionId)}/lessons`;
export const createLesson = (classId, sectionId, data) => send("post", lessons(classId, sectionId), { data });
export const updateLesson = (classId, sectionId, lessonId, data) => send("put", `${lessons(classId, sectionId)}/${id(lessonId)}`, { data });
export const deleteLesson = (classId, sectionId, lessonId) => send("delete", `${lessons(classId, sectionId)}/${id(lessonId)}`);
export const reorderLessons = (classId, sectionId, ids) => send("patch", `${lessons(classId, sectionId)}/reorder`, { data: { ids } });

// Students
export const getStudents = async (classId, params) => toList(await send("get", `/${id(classId)}/students`, { params }));
export const getStudent = async (classId, userId) => toData(await send("get", `/${id(classId)}/students/${id(userId)}`));
export const getAnalytics = async (classId) => toData(await send("get", `/${id(classId)}/analytics`));
export const setUserAccess = (classId, data) => send("post", `/${id(classId)}/enroll-user`, { data });

// Uploads
export const createUploadUrl = async (data) => toData(await send("post", "/upload-url", { data }));
export const refreshUploadUrl = async (data) => toData(await send("post", "/upload-url/refresh", { data }));
