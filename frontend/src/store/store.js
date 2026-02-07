export const useAuthStore = create((set, get) => ({
  user: null,
  token: localStorage.getItem('token') || null,
  isLoading: false,
  error: null,

  setUser: (user) => set({ user }),

  setToken: (token) => {
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
    set({ token });
  },

  // ✅ REGISTER
  register: async (username, email, password, confirmPassword) => {
    set({ isLoading: true, error: null });

    try {
      const response = await authAPI.register({
        username,
        email,
        password,
        confirmPassword
      });

      // ⭐ Safely extract token (handles multiple backend formats)
      const token =
        response.data.token ||
        response.data.accessToken ||
        response.data.data?.token;

      if (!token) {
        throw new Error("Token not found in register response");
      }

      get().setToken(token);

      set({
        user: response.data.user || response.data.data?.user || null,
        isLoading: false
      });

      return response.data;

    } catch (error) {

      const message =
        error.response?.data?.error ||
        error.message ||
        'Registration failed';

      set({ error: message, isLoading: false });

      throw new Error(message);
    }
  },

  // ✅ LOGIN (FULLY FIXED)
  login: async (email, password) => {

    set({ isLoading: true, error: null });

    try {

      const response = await authAPI.login({
        email,
        password
      });

      // ⭐ DEBUG (remove later if you want)
      console.log("LOGIN RESPONSE:", response.data);

      // ⭐ Bulletproof token extraction
      const token =
        response.data.token ||
        response.data.accessToken ||
        response.data.data?.token;

      if (!token) {
        throw new Error("Token not found in login response");
      }

      // ⭐ Save token properly
      get().setToken(token);

      set({
        user: response.data.user || response.data.data?.user || null,
        isLoading: false
      });

      return response.data;

    } catch (error) {

      const message =
        error.response?.data?.error ||
        error.message ||
        'Login failed';

      set({ error: message, isLoading: false });

      throw new Error(message);
    }
  },

  // ✅ LOGOUT
  logout: () => {
    localStorage.removeItem('token');
    set({
      user: null,
      token: null,
      error: null
    });
  },

  // ✅ AUTO FETCH USER (VERY IMPORTANT FOR PRO APPS)
  fetchCurrentUser: async () => {

    const token = localStorage.getItem('token');

    if (!token) return null;

    set({ isLoading: true });

    try {

      const response = await authAPI.getCurrentUser();

      set({
        user: response.data.user || null,
        isLoading: false
      });

      return response.data.user;

    } catch (error) {

      // Token invalid → logout automatically
      localStorage.removeItem('token');

      set({
        user: null,
        token: null,
        isLoading: false
      });

      return null;
    }
  }
}));
