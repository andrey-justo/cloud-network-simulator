import { createRoot } from "react-dom/client";
import { App } from "./App";

const root = document.getElementById("root");
if (!root) throw new Error("The study dashboard root element is missing.");
createRoot(root).render(<App />);
