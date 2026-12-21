import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { authApi, dashboardApi, facultyApi } from '../services/resources';
import { sessionStore } from '../services/api';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export async function hydrateUser(user) {
  if (!user || user.must_change_password) return user;
  if (user.role === 'student') {
    const dashboard = await dashboardApi.get('student');
    const student = dashboard.profileSummary;
    return {
      ...user,
      studentId: student.id,
      prn: student.prn,
      department: student.department,
      semester: student.semester,
      full_name: [student.first_name, student.middle_name, student.last_name].filter(Boolean).join(' '),
    };
  }
  if (user.role === 'faculty') {
    const faculty = await facultyApi.me();
    return {
      ...user,
      faculty_code: faculty.faculty_code,
      department: faculty.department,
    };
  }
  return user;
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(sessionStore.get()));

  useEffect(() => {
    if (!sessionStore.get()) return;
    authApi.me()
      .then((currentUser) => (currentUser.must_change_password ? currentUser : hydrateUser(currentUser)))
      .then(setUser)
      .catch(() => {
        sessionStore.clear();
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, []);

  const login = useCallback(async (email, password) => {
    const result = await authApi.login({ email, password });
    sessionStore.set({
      access_token: result.accessToken,
      refresh_token: result.refreshToken,
      expires_in: result.expiresIn,
    });
    try {
      const currentUser = result.user.must_change_password
        ? result.user
        : await hydrateUser(result.user);
      setUser(currentUser);
      return currentUser;
    } catch (error) {
      sessionStore.clear();
      throw error;
    }
  }, []);

  const logout = useCallback(async () => {
    try { await authApi.logout(); } catch { /* ignore: we are leaving anyway */ }
    sessionStore.clear();
    setUser(null);
  }, []);

  const value = useMemo(() => ({ user, loading, login, logout, setUser }), [user, loading, login, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
