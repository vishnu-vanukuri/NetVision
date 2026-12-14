import React, { useState } from 'react';
import { Sidebar } from './components/Layout/Sidebar';
import { Topbar } from './components/Layout/Topbar';
import { DashboardOverview } from './components/Modules/DashboardOverview';
import { TopologySimulator } from './components/Modules/TopologySimulator';
import { OsiModelVisualizer } from './components/Modules/OsiModelVisualizer';
import { TcpUdpSimulator } from './components/Modules/TcpUdpSimulator';
import { SubnettingCalculator } from './components/Modules/SubnettingCalculator';
import { MonitoringDashboard } from './components/Modules/MonitoringDashboard';
import { DnsDhcpSimulator } from './components/Modules/DnsDhcpSimulator';
import { NetworkSecurityLab } from './components/Modules/NetworkSecurityLab';
import { PracticalLab } from './components/Modules/PracticalLab';
import { LearningCenter } from './components/Modules/LearningCenter';
import { useApp } from './context/AppContext';

export default function App() {
  const { activeModule } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const renderActiveModule = () => {
    switch (activeModule) {
      case 'topology':
        return <TopologySimulator />;
      case 'osi':
        return <OsiModelVisualizer />;
      case 'tcp-udp':
        return <TcpUdpSimulator />;
      case 'subnetting':
        return <SubnettingCalculator />;
      case 'monitoring':
        return <MonitoringDashboard />;
      case 'dns-dhcp':
        return <DnsDhcpSimulator />;
      case 'security':
        return <NetworkSecurityLab />;
      case 'lab':
        return <PracticalLab />;
      case 'learning':
        return <LearningCenter />;
      case 'overview':
      default:
        return <DashboardOverview />;
    }
  };

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <Sidebar mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Topbar onOpenMobile={() => setMobileOpen(true)} />
        <main className="mx-auto w-full max-w-7xl flex-1 p-4 sm:p-6">{renderActiveModule()}</main>
      </div>
    </div>
  );
}
