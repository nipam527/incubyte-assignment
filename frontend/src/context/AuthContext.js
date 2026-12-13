import { createContext } from 'react';

// Holds { user, isAuthenticated, isAdmin, login, register, logout }.
export const AuthContext = createContext(null);