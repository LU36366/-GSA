import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { ResumeWorkbench } from "../app/ResumeWorkbench";
import "../app/globals.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ResumeWorkbench />
  </StrictMode>,
);
