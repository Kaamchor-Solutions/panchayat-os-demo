import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { AppProvider, useApp } from "./state/app";
import { Layout } from "./components/Layout";
import { landingRoute } from "./state/roles";
import GPHome from "./screens/GPHome";
import Planner from "./screens/Planner";
import Pack from "./screens/Pack";
import StateView from "./screens/StateView";
import DistrictView from "./screens/DistrictView";
import Sabha from "./screens/Sabha";
import Revenue from "./screens/Revenue";
import Books from "./screens/Books";
import Environment from "./screens/Environment";
import Assets from "./screens/Assets";
import Sources from "./screens/Sources";
import PlanBuilder from "./screens/PlanBuilder";
import Centre from "./screens/Centre";
import Public from "./screens/Public";
import PhoneApp from "./screens/PhoneApp";
import { AskPanel } from "./ask/AskPanel";
import { DemoBar } from "./demo/DemoBar";

function Landing() {
  const { s } = useApp();
  return <Navigate to={landingRoute(s.role, s.regime)} replace />;
}

function Shell() {
  const { s } = useApp();
  return (
    <>
    <DemoBar />
    <Layout key={s.revision} overlays={<AskPanel />}>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/state" element={<StateView />} />
        <Route path="/district/:id?" element={<DistrictView scope="district" key="d" />} />
        <Route path="/block/:id?" element={<DistrictView scope="block" key="b" />} />
        <Route path="/home" element={<GPHome />} />
        <Route path="/planner" element={<Planner />} />
        <Route path="/pack" element={<Pack />} />
        <Route path="/sabha" element={<Sabha />} />
        <Route path="/plan" element={<PlanBuilder />} />
        <Route path="/books" element={<Books />} />
        <Route path="/revenue" element={<Revenue />} />
        <Route path="/environment" element={<Environment />} />
        <Route path="/assets" element={<Assets />} />
        <Route path="/sources" element={<Sources />} />
        <Route path="/centre" element={<Centre />} />
        <Route path="/public" element={<Public />} />
        <Route path="/phone" element={<PhoneApp />} />
        <Route path="*" element={<Landing />} />
      </Routes>
    </Layout>
    </>
  );
}

export default function App() {
  return (
    <HashRouter>
      <AppProvider><Shell /></AppProvider>
    </HashRouter>
  );
}
