import { useEffect } from "react";
import { auth } from "@/lib/firebase/auth";
import { onAuthStateChanged } from "firebase/auth";
import { useAuthStore } from "@/feature/auth"
import { router } from "@/app/router/router";

export default function useAuth(){
    useEffect(() => onAuthStateChanged(auth, (user) => {
        const { setLoading, setUser } = useAuthStore.getState();
        setUser(user);
        setLoading(false);
        void router.invalidate();
    }), []);
}