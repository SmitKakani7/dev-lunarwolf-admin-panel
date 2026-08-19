import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { SignIn, signOut } from "@/api/auth";
import { fetchAllRoles } from "@/api/supabaseRoles";

const safeJsonParse = (key, fallback) => {
  if (typeof window === "undefined") return fallback;
  try {
    const val = localStorage.getItem(key);
    if (!val || val === "undefined") return fallback;
    return JSON.parse(val);
  } catch (e) {
    console.error(`Error parsing localStorage key "${key}":`, e);
    return fallback;
  }
};

export const loginUser = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const response = await SignIn(credentials);
      const { access_token, refresh_token, user } = response.data.data;

      // Fetch all roles and store role ID -> name mapping
      let allRoles = {};
      try {
        const roles = await fetchAllRoles();
        allRoles = Object.fromEntries(
          roles.map((role) => [role.id, role.name])
        );
      } catch (err) {
        console.error("Failed to fetch roles:", err);
      }

      if (typeof window !== "undefined") {
        localStorage.setItem("token", access_token);
        localStorage.setItem("user", JSON.stringify(user));
        localStorage.setItem("allRoles", JSON.stringify(allRoles));
        if (refresh_token) localStorage.setItem("refresh_token", refresh_token);
        if (user?.roles?.permissions) {
          localStorage.setItem(
            "permissions",
            JSON.stringify(user.roles.permissions)
          );
        }
      }
      return { token: access_token, user, allRoles };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || "Login failed"
      );
    }
  }
);

export const logoutUser = createAsyncThunk("auth/logout", async () => {
  await signOut();
});

const authSlice = createSlice({
  name: "auth",
  initialState: {
    user: safeJsonParse("user", null),
    token:
      typeof window !== "undefined" ? localStorage.getItem("token") : null,
    allRoles: safeJsonParse("allRoles", {}),
    permissions: safeJsonParse("permissions", null),
    loading: false,
    error: null,
  },
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setCredentials: (state, action) => {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.allRoles = action.payload.allRoles || {};
    },
    setPermissions: (state, action) => {
      state.permissions = action.payload;
      if (typeof window !== "undefined") {
        localStorage.setItem("permissions", JSON.stringify(action.payload));
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(loginUser.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload.user;
        state.token = action.payload.token;
        state.allRoles = action.payload.allRoles || {};
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logoutUser.fulfilled, (state) => {
        state.user = null;
        state.token = null;
        state.allRoles = {};
        state.permissions = null;
        if (typeof window !== "undefined") {
          localStorage.removeItem("permissions");
          localStorage.removeItem("user");
          localStorage.removeItem("allRoles");
        }
      });
  },
});

export const { clearError, setCredentials, setPermissions } = authSlice.actions;
export default authSlice.reducer;
