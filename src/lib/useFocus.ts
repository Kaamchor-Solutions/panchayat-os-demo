// Scrolls to and briefly highlights a panel named in the URL (?focus=, ?panel=, ?step=).
import { useEffect } from "react";
import { useSearchParams } from "react-router-dom";

export function useFocusPanel(keys: string[] = ["focus", "panel", "step"]) {
  const [q] = useSearchParams();
  const target = keys.map((k) => q.get(k)).find(Boolean);
  useEffect(() => {
    if (!target) return;
    const id = `panel-${target}`;
    const t = window.setTimeout(() => {
      const el = document.getElementById(id); if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.classList.add("demo-focus");
      window.setTimeout(() => el.classList.remove("demo-focus"), 2600);
    }, 120);
    return () => window.clearTimeout(t);
  }, [target]);
  return target;
}
