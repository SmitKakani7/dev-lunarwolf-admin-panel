import axiosInstance from "@/lib/axiosInstance";

const COURSES_URL = "/admin/courses";

export const getCourses = (params) =>
  axiosInstance.get(COURSES_URL, { params });

export const getCourseById = (id) =>
  axiosInstance.get(`${COURSES_URL}/${id}`);

export const createCourse = (data) =>
  axiosInstance.post(COURSES_URL, data);

export const updateCourse = (id, data) =>
  axiosInstance.put(`${COURSES_URL}/${id}`, data);

export const deleteCourse = (id) =>
  axiosInstance.delete(`${COURSES_URL}/${id}`);

export const updateCourseStatus = (id, data) =>
  axiosInstance.patch(`${COURSES_URL}/${id}/status`, data);
