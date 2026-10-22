"use client"

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { AuthUser } from "../types/auth";
import { apiLogin, apiMe, apiRegister } from "../lib/api";

const TOKEN_KEY = "matiks_token";

type AuthStatus = "loading" | "authenticated" | "unauthenticated"

type AuthContextState = {
    token: string | null;
    user: AuthUser | null;
    login: (email: string, password: string) => Promise<void>;
    register: (email: string, password: string) => Promise<void>;
    logout: () => void;
    status: AuthStatus;
}

const AuthContext = createContext<AuthContextState | null>(null);

export function AuthProvider({children}: {children: React.ReactNode}) {
    const [token,setToken] = useState<string | null>(null);
    const [user,setUser] = useState<AuthUser|null>(null)
    const [status,setStatus] = useState<AuthStatus>("loading");
    
    const hydrate = useCallback(async (nextToken: string) => {
        try {
            const me= await apiMe(nextToken);
            setUser(me);
            setToken(nextToken);
            setStatus("authenticated");
        } catch{
            localStorage.removeItem(TOKEN_KEY);
            setToken(null);
            setUser(null);
            setStatus("unauthenticated");
        }
    },[])

    useEffect(() => {
        const stored = localStorage.getItem(TOKEN_KEY);
        if(stored) {
            hydrate(stored);
        } else {
            setStatus("unauthenticated");
        }
    }, [hydrate]);
    const login = useCallback(
        async (email:string, password:string)=>{
            const{ token: newToken }= await apiLogin(email,password);
            localStorage.setItem(TOKEN_KEY,newToken)
            await hydrate(newToken);
        }, [hydrate],
    );

    const register = useCallback(
        async(email:string, password:string)=>{
            await apiRegister(email,password);
            await login(email,password);
        },
        [login]
    )

    const logout = useCallback(()=>{
        localStorage.removeItem(TOKEN_KEY);
        setToken(null);
        setUser(null);
        setStatus("unauthenticated")
    }, [])

    return (
        <AuthContext.Provider value={{token,user,login,register,logout,status}}>
            {children}
        </AuthContext.Provider>
    )
}

export const useAuth = () => {
    const ctx = useContext(AuthContext);
    if(!ctx) {
        throw new Error("useAuth must be used within AuthProvider");
    }
    return ctx;
}
