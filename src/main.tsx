import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import App from "./App";
import { APP_NAME } from "./config";

document.title = `${APP_NAME} prototype`;

createRoot(document.getElementById("root")!).render(<StrictMode><App /></StrictMode>);
