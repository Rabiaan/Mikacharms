import { createContext } from "react";
import type { StoreContextValue } from "@/types/store";

export const StoreContext = createContext<StoreContextValue | null>(null);
