import React, { useState } from 'react';
import POSSystem from './POSSystem';
import SalesHistory from './SalesHistory';
import UserProfile from './UserProfile';
import DeletedBills from '../DeletedBills'; // <-- Correct import
import { History, User, Edit3,Trash2 } from 'lucide-react'; // <-- Add XCircle

type TabType = 'Products' | 'history' | 'deleted' | 'profile'; // <-- Add 'deleted'

const UserDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>('Products');

  const tabs = [
    { id: 'Products', label: 'Products', icon: Edit3 },
    { id: 'history', label: 'Sales History', icon: History },
    { id: 'deleted', label: 'Deleted Bills', icon: Trash2 }, // <-- New tab
    { id: 'profile', label: 'My Profile', icon: User }
  ];

  return (
    <div className="bg-gradient-to-br from-[#e0e7ff] via-[#f8fafc] to-[#f8fafc] rounded-3xl shadow-2xl p-8 mx-auto my-8 max-w-7xl">
      <div className="mb-8 flex justify-center">
        <nav className="flex space-x-2 bg-white rounded-xl shadow px-2 py-2 border border-gray-200">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`
                  flex items-center space-x-2 px-4 py-2 rounded-lg font-medium transition
                  ${isActive
                    ? 'bg-gray-100 text-indigo-600 shadow border border-indigo-200'
                    : 'text-gray-700 hover:bg-indigo-600 hover:text-white'
                  }
                  focus:outline-none
                  group
                `}
              >
                <Icon
                  className={`
                    w-5 h-5 transition
                    ${isActive
                      ? 'text-indigo-500'
                      : 'text-gray-400 group-hover:text-white group-hover:drop-shadow'
                    }
                  `}
                />
                <span className={`
                    transition
                    ${isActive ? 'font-bold' : ''}
                  `}
                >
                  {tab.label}
                </span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-6">
        {activeTab === 'Products' && <POSSystem />}
        {activeTab === 'history' && <SalesHistory />}
        {activeTab === 'deleted' && <DeletedBills />} {/* <-- New tab content */}
        {activeTab === 'profile' && <UserProfile />}
      </div>
    </div>
  );
};

export default UserDashboard;