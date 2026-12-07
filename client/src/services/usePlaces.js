import { createContext, useContext } from "react";
import defaults from "../data/destinations";
export const Catalog = createContext(defaults);
export const usePlaces = () => useContext(Catalog);
