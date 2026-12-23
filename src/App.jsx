import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './contexts/AppContext';
import { ToastProvider } from './components/ToastProvider';
import { ConfirmProvider } from './components/ConfirmProvider';
import Layout from './components/Layout';
import Dashboard from './modules/Dashboard';
import Vision from './modules/Vision';
import Brand from './modules/Brand';
import Team from './modules/Team';
import Services from './modules/Services';
import Technical from './modules/Technical';
import Portfolio from './modules/Portfolio';
import CRM from './modules/CRM';
import Projects from './modules/Projects';
import Content from './modules/Content';
import Finance from './modules/Finance';
import Growth from './modules/Growth';
import Documents from './modules/Documents';
import Tasks from './modules/Tasks';
import Milestones from './modules/Milestones';
import Roadmap from './modules/Roadmap';
import Settings from './modules/Settings';

function App() {
  return (
    <AppProvider>
      <ToastProvider>
        <ConfirmProvider>
          <BrowserRouter>
            <Layout>
              <Routes>
                <Route path="/" element={<Dashboard />} />
                <Route path="/vision" element={<Vision />} />
                <Route path="/brand" element={<Brand />} />
                <Route path="/team" element={<Team />} />
                <Route path="/services" element={<Services />} />
                <Route path="/technical" element={<Technical />} />
                <Route path="/portfolio" element={<Portfolio />} />
                <Route path="/crm" element={<CRM />} />
                <Route path="/projects" element={<Projects />} />
                <Route path="/content" element={<Content />} />
                <Route path="/finance" element={<Finance />} />
                <Route path="/growth" element={<Growth />} />
                <Route path="/documents" element={<Documents />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/milestones" element={<Milestones />} />
                <Route path="/roadmap" element={<Roadmap />} />
                <Route path="/settings" element={<Settings />} />
              </Routes>
            </Layout>
          </BrowserRouter>
        </ConfirmProvider>
      </ToastProvider>
    </AppProvider>
  );
}

export default App;
