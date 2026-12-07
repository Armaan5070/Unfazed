import { useCallback, useState } from "react";
import { ClientAuthContext } from "./clientAuth.js";

export function ClientAuthProvider({ children }) {
    const [account, setAccount] = useState(() => {
        try {
            const savedAccount = localStorage.getItem("clientAccount");
            return savedAccount ? JSON.parse(savedAccount) : null;
        } catch {
            localStorage.removeItem("clientAccount");
            return null;
        }
    });

    const login = useCallback((token, clientAccount) => {
        localStorage.setItem("clientToken", token);
        localStorage.setItem("clientAccount", JSON.stringify(clientAccount));
        setAccount(clientAccount);
    }, []);

    const logout = useCallback(() => {
        localStorage.removeItem("clientToken");
        localStorage.removeItem("clientAccount");
        setAccount(null);
    }, []);

    return (
        <ClientAuthContext.Provider value={{ account, login, logout }}>
            {children}
        </ClientAuthContext.Provider>
    );
}
