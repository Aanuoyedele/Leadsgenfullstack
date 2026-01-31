'use client';

import { useState } from 'react';
import { 
  User, 
  CreditCard, 
  Bell, 
  Key, 
  Save, 
  CheckCircle,
  Eye,
  EyeOff
} from 'lucide-react';

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('api');
  const [showKey, setShowKey] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [saved, setSaved] = useState(false);

  // Mock initial state (this would come from env/db)
  const [settings, setSettings] = useState({
    googleKey: process.env.NEXT_PUBLIC_GOOGLE_MAPS_KEY || 'AIzaSy********************',
    openaiKey: 'sk-proj-********************',
    maxSearchResults: 100,
    emailNotifications: true,
    autoEnrich: true,
  });

  const handleSave = () => {
    setIsLoading(true);
    // Simulate API call
    setTimeout(() => {
      setIsLoading(false);
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    }, 1000);
  };

  const tabs = [
    { id: 'profile', label: 'Profile', icon: User },
    { id: 'api', label: 'API Keys', icon: Key },
    { id: 'billing', label: 'Billing', icon: CreditCard },
    { id: 'notifications', label: 'Notifications', icon: Bell },
  ];

  return (
    <div className="p-6 lg:p-8 max-w-5xl mx-auto">
      {/* Header */}
      <div className="mb-8">
        <p className="text-sm text-[#94a3b8] font-medium">Settings</p>
        <h1 className="text-2xl font-bold text-[#1e1b4b]">Account Settings</h1>
      </div>

      <div className="grid md:grid-cols-4 gap-8">
        {/* Sidebar Nav */}
        <nav className="space-y-2">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium ${
                  activeTab === tab.id
                    ? 'bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white shadow-lg shadow-purple-500/20'
                    : 'text-[#64748b] hover:bg-[#f8fafc] hover:text-[#1e1b4b]'
                }`}
              >
                <Icon className="w-5 h-5" />
                {tab.label}
              </button>
            );
          })}
        </nav>

        {/* Content Area */}
        <div className="md:col-span-3 space-y-6">
          
          {/* API Keys Section (Default Active) */}
          {activeTab === 'api' && (
            <div className="bg-white border border-[#e8eef7] rounded-2xl p-6 shadow-sm">
              <h2 className="text-xl font-bold text-[#1e1b4b] mb-4 flex items-center gap-2">
                <div className="w-10 h-10 bg-[#ede9fe] rounded-xl flex items-center justify-center">
                  <Key className="w-5 h-5 text-[#6366f1]" />
                </div>
                API Configuration
              </h2>
              <p className="text-sm text-[#64748b] mb-6">
                Connect your external services to enable search and enrichment features.
              </p>

              <div className="space-y-6">
                {/* Google Maps Key */}
                <div>
                  <label className="block text-sm font-medium text-[#1e1b4b] mb-2">Google Places API Key</label>
                  <div className="relative">
                    <input
                      type={showKey ? 'text' : 'password'}
                      value={settings.googleKey}
                      onChange={(e) => setSettings({ ...settings, googleKey: e.target.value })}
                      className="w-full px-4 py-3 bg-[#f8fafc] border border-[#e8eef7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6366f1]/30 focus:border-[#6366f1] pr-12 font-mono text-sm transition-all"
                      placeholder="AIzaSy..."
                    />
                    <button 
                      onClick={() => setShowKey(!showKey)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94a3b8] hover:text-[#6366f1] transition"
                    >
                      {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p className="text-xs text-[#94a3b8] mt-2">
                    Required for location search. <a href="#" className="text-[#6366f1] hover:underline">Get a key here</a>.
                  </p>
                </div>

                {/* OpenAI Key */}
                <div>
                  <label className="block text-sm font-medium text-[#1e1b4b] mb-2">OpenAI API Key (Optional)</label>
                  <div className="relative">
                    <input
                      type="password"
                      value={settings.openaiKey}
                      onChange={(e) => setSettings({ ...settings, openaiKey: e.target.value })}
                      className="w-full px-4 py-3 bg-[#f8fafc] border border-[#e8eef7] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#6366f1]/30 focus:border-[#6366f1] font-mono text-sm transition-all"
                      placeholder="sk-proj-..."
                    />
                  </div>
                  <p className="text-xs text-[#94a3b8] mt-2">
                    Used for AI contact enrichment and lead scoring.
                  </p>
                </div>
              </div>

              <div className="mt-8 pt-6 border-t border-[#e8eef7] flex justify-end">
                <button 
                  onClick={handleSave}
                  disabled={isLoading}
                  className="px-6 py-2.5 bg-gradient-to-r from-[#6366f1] to-[#8b5cf6] text-white font-medium rounded-xl hover:shadow-lg hover:shadow-purple-500/30 transition-all flex items-center gap-2 disabled:opacity-50"
                >
                  {isLoading ? (
                    'Saving...'
                  ) : saved ? (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Saved!
                    </>
                  ) : (
                    <>
                      <Save className="w-4 h-4" />
                      Save Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          )}

          {/* Profile Placeholder */}
          {activeTab === 'profile' && (
             <div className="bg-white border border-[#e8eef7] rounded-2xl p-6 text-center py-12">
               <div className="w-20 h-20 mx-auto bg-[#ede9fe] rounded-full flex items-center justify-center mb-4">
                 <User className="w-10 h-10 text-[#6366f1]" />
               </div>
               <h3 className="text-lg font-semibold text-[#1e1b4b]">Profile Settings</h3>
               <p className="text-[#64748b] mb-6">Manage your personal information.</p>
               <button className="text-[#6366f1] hover:underline text-sm font-medium">Update Password</button>
             </div>
          )}

          {/* Billing Placeholder */}
          {activeTab === 'billing' && (
             <div className="bg-white border border-[#e8eef7] rounded-2xl p-6 text-center py-12">
               <div className="w-20 h-20 mx-auto bg-[#fce7f3] rounded-full flex items-center justify-center mb-4">
                 <CreditCard className="w-10 h-10 text-[#ec4899]" />
               </div>
               <h3 className="text-lg font-semibold text-[#1e1b4b]">Billing & Plans</h3>
               <p className="text-[#64748b] mb-6">Current Plan: <strong className="text-[#6366f1]">Pro</strong> ($49/mo)</p>
               <button className="px-4 py-2 bg-[#ede9fe] text-[#6366f1] rounded-xl font-medium hover:bg-[#ddd6fe] transition">Manage Subscription</button>
             </div>
          )}

          {/* Notifications Placeholder */}
          {activeTab === 'notifications' && (
             <div className="bg-white border border-[#e8eef7] rounded-2xl p-6 text-center py-12">
               <div className="w-20 h-20 mx-auto bg-[#dcfce7] rounded-full flex items-center justify-center mb-4">
                 <Bell className="w-10 h-10 text-[#22c55e]" />
               </div>
               <h3 className="text-lg font-semibold text-[#1e1b4b]">Notification Settings</h3>
               <p className="text-[#64748b] mb-6">Configure how you receive alerts and updates.</p>
               <button className="px-4 py-2 bg-[#dcfce7] text-[#22c55e] rounded-xl font-medium hover:bg-[#bbf7d0] transition">Configure Alerts</button>
             </div>
          )}
        </div>
      </div>
    </div>
  );
}
