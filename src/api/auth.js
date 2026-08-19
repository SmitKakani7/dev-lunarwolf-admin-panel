import axios from "axios";

const BASE_URL = process.env.NEXT_PUBLIC_BACKEND_URL;

export const SignIn = async (data) => {
  const payload = {
    ...data,
    isAdmin: true,
  };
  const res = await axios.post(`${BASE_URL}/auth/login`, payload, {
    headers: { "Content-Type": "application/json" },
  });
  return res;
};

export const SignUp = async (data) => {
  const res = await axios.post(`${BASE_URL}/auth/signup`, data, {
    headers: { "Content-Type": "application/json", Accept: "application/json" },
  });
  return res;
};

export const refreshAccessToken = async () => {
  const refresh_token = localStorage.getItem("refresh_token");
  if (!refresh_token) throw new Error("No refresh token");
  const res = await axios.post(
    `${BASE_URL}/auth/refresh-token`,
    { refresh_token },
    { headers: { "Content-Type": "application/json" } }
  );
  return res.data?.data || res.data; // unwrap nested { success, data: { access_token } }
};

export const signOut = async () => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("token");
    localStorage.removeItem("refresh_token");
  }
};
