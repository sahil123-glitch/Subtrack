import { createContext } from 'react';

// { user, status: 'loading' | 'ready', login, register, logout }
export const AuthContext = createContext(null);
